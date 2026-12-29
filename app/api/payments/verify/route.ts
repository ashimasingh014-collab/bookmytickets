
import { NextResponse, connection } from "next/server";
import {
  createHmac,
  timingSafeEqual,
  randomBytes,
} from "crypto";
import Razorpay from "razorpay";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(request: Request) {
  await connection();

  try {
    // 1. Authenticate user.
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    // 2. Validate payment details.
    const {
      reservationId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await request.json();

    if (
      typeof reservationId !== "string" ||
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid payment details." },
        { status: 400 }
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error("Razorpay credentials are missing.");
    }

    // 3. Find reservation belonging to logged-in user.
    const reservation = await prisma.reservation.findFirst({
      where: {
        id: reservationId,
        user: {
          email: session.user.email,
        },
      },
      include: {
        event: true,
        payment: true,
      },
    });

    if (!reservation || !reservation.payment) {
      return NextResponse.json(
        { error: "Reservation or payment not found." },
        { status: 404 }
      );
    }

    // 4. Make repeated verification requests safe.
    if (
      reservation.payment.status === "SUCCESS" &&
      reservation.status === "CONFIRMED"
    ) {
      return NextResponse.json({
        message: "Payment already verified.",
        confirmed: true,
      });
    }

    // 5. Check reservation status and expiry.
    if (
      reservation.status !== "PENDING" ||
      reservation.expiresAt <= new Date()
    ) {
      return NextResponse.json(
        {
          error:
            "Reservation has expired or is no longer active.",
        },
        { status: 400 }
      );
    }

    // 6. Check Razorpay order ID.
    if (
      reservation.payment.razorpayOrderId !==
      razorpay_order_id
    ) {
      return NextResponse.json(
        { error: "Payment order does not match." },
        { status: 400 }
      );
    }

    // 7. Verify Razorpay payment signature.
    const expectedSignature = createHmac(
      "sha256",
      keySecret
    )
      .update(
        `${razorpay_order_id}|${razorpay_payment_id}`
      )
      .digest("hex");

    const received = Buffer.from(
      razorpay_signature,
      "hex"
    );

    const expected = Buffer.from(
      expectedSignature,
      "hex"
    );

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return NextResponse.json(
        { error: "Invalid payment signature." },
        { status: 400 }
      );
    }

    // 8. Fetch actual payment from Razorpay.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    // 9. Calculate expected event-specific amount.
    const expectedAmount =
      reservation.event.pricePaise *
      reservation.quantity;

    // Compare Razorpay amount, saved database amount,
    // and the current reservation amount.
    if (
      payment.order_id !== razorpay_order_id ||
      payment.amount !== reservation.payment.amountPaise ||
      payment.amount !== expectedAmount ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return NextResponse.json(
        {
          error:
            "Payment amount or details do not match the reservation.",
        },
        { status: 400 }
      );
    }

    // 10. Confirm payment, reservation and tickets atomically.
    await prisma.$transaction(async (tx) => {
      const paymentUpdated = await tx.payment.updateMany({
        where: {
          reservationId: reservation.id,
          status: "PENDING",
          razorpayOrderId: razorpay_order_id,
          amountPaise: expectedAmount,
        },
        data: {
          status: "SUCCESS",
          razorpayPaymentId: razorpay_payment_id,
        },
      });

      if (paymentUpdated.count !== 1) {
        throw new Error(
          "Payment has already been processed or amount changed."
        );
      }

      const reservationUpdated =
        await tx.reservation.updateMany({
          where: {
            id: reservation.id,
            status: "PENDING",
            expiresAt: {
              gt: new Date(),
            },
          },
          data: {
            status: "CONFIRMED",
          },
        });

      if (reservationUpdated.count !== 1) {
        throw new Error(
          "Reservation expired during payment."
        );
      }

      await tx.event.update({
        where: {
          id: reservation.eventId,
        },
        data: {
          bookedCount: {
            increment: reservation.quantity,
          },
          reservedCount: {
            decrement: reservation.quantity,
          },
        },
      });

      // Generate one unique QR ticket per reserved seat.
      await tx.ticket.createMany({
        data: Array.from(
          { length: reservation.quantity },
          (_, index) => ({
            reservationId: reservation.id,
            ticketNumber: index + 1,
            qrCode: randomBytes(32).toString("hex"),
          })
        ),
      });
    });

    return NextResponse.json({
      message:
        "Payment verified and tickets generated!",
      confirmed: true,
    });
  } catch (error) {
    console.error(
      "Payment verification error:",
      error
    );

    return NextResponse.json(
      { error: "Could not verify payment." },
      { status: 500 }
    );
  }
}
