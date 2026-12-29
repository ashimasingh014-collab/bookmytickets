
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const instant = false;

export async function POST(request: Request) {
  await connection();

  try {
    // 1. Verify admin access
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Please log in." },
        { status: 401 }
      );
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { success: false, message: "Admin access required." },
        { status: 403 }
      );
    }

    // 2. Read QR token
    const body = await request.json().catch(() => null);
    const token = body?.token;

    if (typeof token !== "string" || token.length < 20 || token.length > 500) {
      return NextResponse.json(
        { success: false, message: "Invalid QR code." },
        { status: 400 }
      );
    }

    // 3. Find ticket and verify booking/payment
    const ticket = await prisma.ticket.findUnique({
      where: { qrCode: token },
      include: {
        reservation: {
          include: {
            event: { select: { title: true } },
            payment: { select: { status: true } },
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { success: false, message: "Invalid ticket. Ticket not found." },
        { status: 404 }
      );
    }

    if (ticket.reservation.status !== "CONFIRMED") {
      return NextResponse.json(
        { success: false, message: "Booking is not confirmed." },
        { status: 400 }
      );
    }

    if (ticket.reservation.payment?.status !== "SUCCESS") {
      return NextResponse.json(
        { success: false, message: "Payment has not been verified." },
        { status: 400 }
      );
    }

    if (ticket.status === "USED") {
      return NextResponse.json(
        { success: false, message: "This ticket has already been used." },
        { status: 409 }
      );
    }

    if (ticket.status !== "VALID") {
      return NextResponse.json(
        { success: false, message: "This ticket is not valid." },
        { status: 400 }
      );
    }

    // 4. Atomically mark ticket as USED.
    // Only one simultaneous scan can succeed.
    const result = await prisma.ticket.updateMany({
      where: {
        id: ticket.id,
        status: "VALID",
      },
      data: {
        status: "USED",
        checkedInAt: new Date(),
      },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { success: false, message: "This ticket has already been used." },
        { status: 409 }
      );
    }

    // 5. Return successful check-in
    return NextResponse.json({
      success: true,
      message: "Check-in successful!",
      ticket: {
        ticketNumber: ticket.ticketNumber,
        eventTitle: ticket.reservation.event.title,
        checkedInAt: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Check-in error:", error);

    return NextResponse.json(
      { success: false, message: "Something went wrong during check-in." },
      { status: 500 }
    );
  }
}
