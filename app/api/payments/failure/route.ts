
import { NextResponse, connection } from "next/server";
import Razorpay from "razorpay";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(request: Request) {
  await connection();

  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    const {
      reservationId,
      razorpay_order_id,
      razorpay_payment_id,
    } = await request.json();

    if (
      typeof reservationId !== "string" ||
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string"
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

    const reservation = await prisma.reservation.findFirst({
      where: {
        id: reservationId,
        user: { email: session.user.email },
      },
      include: { payment: true },
    });

    if (!reservation || !reservation.payment) {
      return NextResponse.json(
        { error: "Reservation or payment not found." },
        { status: 404 }
      );
    }

    if (
      reservation.payment.razorpayOrderId !== razorpay_order_id
    ) {
      return NextResponse.json(
        { error: "Payment order does not match." },
        { status: 400 }
      );
    }

    if (
      reservation.payment.status === "FAILED" &&
      reservation.payment.razorpayPaymentId === razorpay_payment_id
    ) {
      return NextResponse.json({ success: true });
    }

    if (
      reservation.payment.status !== "PENDING" ||
      reservation.status !== "PENDING"
    ) {
      return NextResponse.json(
        { error: "This payment can no longer be updated." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const payment = await razorpay.payments.fetch(
      razorpay_payment_id
    );

    if (
      payment.order_id !== razorpay_order_id ||
      payment.status !== "failed"
    ) {
      return NextResponse.json(
        { error: "Payment failure could not be verified." },
        { status: 400 }
      );
    }

    await prisma.payment.updateMany({
      where: {
        reservationId,
        status: "PENDING",
        razorpayOrderId: razorpay_order_id,
      },
      data: {
        status: "FAILED",
        razorpayPaymentId: razorpay_payment_id,
      },
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Payment failure update error:", error);

    return NextResponse.json(
      { error: "Could not update payment status." },
      { status: 500 }
    );
  }
}
