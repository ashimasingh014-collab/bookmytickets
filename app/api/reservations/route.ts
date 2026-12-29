
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(request: Request) {
  await connection();

  try {
    // 1. Check authentication
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please log in to reserve tickets." },
        { status: 401 }
      );
    }

    // 2. Find actual database user
    const dbUser = await prisma.user.findUnique({
      where: {
        email: session.user.email,
      },
      select: {
        id: true,
      },
    });

    if (!dbUser) {
      return NextResponse.json(
        { error: "User account not found. Please register again." },
        { status: 404 }
      );
    }

    // 3. Validate reservation details
    const body = await request.json();

    const eventId = body.eventId;
    const quantity = Number(body.quantity);

    if (
      typeof eventId !== "string" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 10
    ) {
      return NextResponse.json(
        { error: "Invalid reservation details." },
        { status: 400 }
      );
    }

    // 4. Create reservation inside transaction
    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
      });

      if (!event || !event.isActive) {
        throw new Error("EVENT_NOT_AVAILABLE");
      }

      // Find expired reservations
      const expiredReservations = await tx.reservation.findMany({
        where: {
          eventId,
          status: "PENDING",
          expiresAt: { lte: new Date() },
        },
        select: {
          id: true,
          quantity: true,
        },
      });

      // Release expired seats
      if (expiredReservations.length > 0) {
        await tx.reservation.updateMany({
          where: {
            id: {
              in: expiredReservations.map((item) => item.id),
            },
          },
          data: { status: "EXPIRED" },
        });

        const expiredSeatCount = expiredReservations.reduce(
          (total, item) => total + item.quantity,
          0
        );

        await tx.event.update({
          where: { id: eventId },
          data: {
            reservedCount: { decrement: expiredSeatCount },
          },
        });
      }

      // Check availability and reserve seats
      const updatedEvent = await tx.event.updateMany({
        where: {
          id: eventId,
          isActive: true,
          bookedCount: {
            lte: event.capacity - quantity,
          },
          reservedCount: {
            lte: event.capacity - quantity - event.bookedCount,
          },
        },
        data: {
          reservedCount: { increment: quantity },
        },
      });

      if (updatedEvent.count !== 1) {
        throw new Error("NOT_ENOUGH_SEATS");
      }

      const reservation = await tx.reservation.create({
        data: {
          userId: dbUser.id,
          eventId,
          quantity,
          status: "PENDING",
          expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      });

      return {
        reservation,
        pricePaise: event.pricePaise,
      };
    });

    // 5. Return reservation details with actual event price
    return NextResponse.json({
      message: "Tickets reserved successfully!",
      reservationId: result.reservation.id,
      quantity: result.reservation.quantity,
      expiresAt: result.reservation.expiresAt,
      totalAmountPaise:
        result.reservation.quantity * result.pricePaise,
    });

  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "NOT_ENOUGH_SEATS"
    ) {
      return NextResponse.json(
        { error: "Not enough seats available." },
        { status: 409 }
      );
    }

    if (
      error instanceof Error &&
      error.message === "EVENT_NOT_AVAILABLE"
    ) {
      return NextResponse.json(
        { error: "Event is unavailable." },
        { status: 404 }
      );
    }

    console.error("Reservation error:", error);

    return NextResponse.json(
      { error: "Could not create reservation." },
      { status: 500 }
    );
  }
}
