
import { NextResponse, connection } from "next/server";
import Razorpay from "razorpay";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(request: Request) {
  await connection();

  try {
    // Check whether the user is logged in.
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 }
      );
    }

    // Read the reservation ID.
    const { reservationId } = await request.json();

    if (!reservationId || typeof reservationId !== "string") {
      return NextResponse.json(
        { error: "Invalid reservation ID." },
        { status: 400 }
      );
    }

    // Find the reservation belonging to this user.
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

    if (!reservation) {
      return NextResponse.json(
        { error: "Reservation not found." },
        { status: 404 }
      );
    }

    // Only active reservations can be paid for.
    if (
      reservation.status !== "PENDING" ||
      reservation.expiresAt <= new Date()
    ) {
      return NextResponse.json(
        { error: "This reservation has expired or is no longer active." },
        { status: 400 }
      );
    }

    if (reservation.payment?.status === "SUCCESS") {
      return NextResponse.json(
        { error: "This reservation has already been paid." },
        { status: 400 }
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      throw new Error("Razorpay credentials are missing.");
    }

    const amount =
      reservation.event.pricePaise * reservation.quantity;

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      throw new Error("Invalid payment amount.");
    }

    // Reuse an existing pending Razorpay order if available.
    if (
      reservation.payment?.status === "PENDING" &&
      reservation.payment.razorpayOrderId
    ) {
      return NextResponse.json({
        orderId: reservation.payment.razorpayOrderId,
        amount,
        currency: "INR",
        keyId,
      });
    }

    // Create a Razorpay order.
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: reservation.id,
      notes: {
        reservationId: reservation.id,
      },
    });

    // Save the payment order in our database.
    await prisma.payment.upsert({
      where: {
        reservationId: reservation.id,
      },
      update: {
        amountPaise: amount,
        status: "PENDING",
        razorpayOrderId: order.id,
        razorpayPaymentId: null,
      },
      create: {
        reservationId: reservation.id,
        amountPaise: amount,
        status: "PENDING",
        razorpayOrderId: order.id,
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount,
      currency: "INR",
      keyId,
    });
  } catch (error) {
    console.error("Razorpay order creation error:", error);

    return NextResponse.json(
      { error: "Could not create payment order." },
      { status: 500 }
    );
  }
}
