
import { NextResponse, connection } from "next/server";
import { createHmac, timingSafeEqual, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  await connection();

  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = request.headers.get("x-razorpay-signature");

    if (!webhookSecret || !signature) {
      return NextResponse.json(
        { error: "Missing webhook configuration." },
        { status: 400 }
      );
    }

    // IMPORTANT: Verify the exact raw request body.
    const rawBody = await request.text();

    const expectedSignature = createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const received = Buffer.from(signature, "hex");
    const expected = Buffer.from(expectedSignature, "hex");

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 400 }
      );
    }

    const body = JSON.parse(rawBody);

    // Failed attempts must not overwrite successful payments.
    // A customer may retry payment using the same order.
    if (body.event === "payment.failed") {
      return NextResponse.json({ received: true });
    }

    if (body.event !== "payment.captured") {
      return NextResponse.json({ received: true });
    }

    const payment = body.payload?.payment?.entity;

    if (
      !payment?.id ||
      !payment?.order_id ||
      typeof payment.amount !== "number" ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return NextResponse.json(
        { error: "Invalid captured payment data." },
        { status: 400 }
      );
    }

    const dbPayment = await prisma.payment.findFirst({
      where: {
        razorpayOrderId: payment.order_id,
      },
      include: {
        reservation: {
          include: {
            event: true,
          },
        },
      },
    });

    if (!dbPayment) {
      console.error("Captured payment has no matching order:", payment.id);
      return NextResponse.json({ received: true });
    }

    const reservation = dbPayment.reservation;

    const expectedAmount =
      reservation.event.pricePaise * reservation.quantity;

    if (payment.amount !== expectedAmount) {
      console.error("Captured payment amount mismatch:", payment.id);
      return NextResponse.json({ received: true });
    }

    // Already successfully processed: do not create tickets again.
    if (
      dbPayment.status === "SUCCESS" &&
      reservation.status === "CONFIRMED"
    ) {
      return NextResponse.json({ received: true });
    }

    // An expired reservation must not consume seats or generate tickets.
    // Log this for manual refund and reconciliation.
    if (
      reservation.status !== "PENDING" ||
      reservation.expiresAt <= new Date()
    ) {
      console.error(
        "URGENT: Captured payment needs refund/reconciliation:",
        payment.id,
        reservation.id
      );

      return NextResponse.json({ received: true });
    }

    await prisma.$transaction(async (tx) => {
      const paymentUpdated = await tx.payment.updateMany({
        where: {
          reservationId: reservation.id,
          razorpayOrderId: payment.order_id,
          status: {
            in: ["PENDING", "FAILED"],
          },
        },
        data: {
          status: "SUCCESS",
          razorpayPaymentId: payment.id,
        },
      });

      if (paymentUpdated.count !== 1) {
        throw new Error("Payment was already processed.");
      }

      const reservationUpdated = await tx.reservation.updateMany({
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
        throw new Error("Reservation expired during confirmation.");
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

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error);

    return NextResponse.json(
      { error: "Webhook processing failed." },
      { status: 500 }
    );
  }
}
