
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  await connection();

  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please log in to view your bookings." },
        { status: 401 }
      );
    }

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
        { error: "User account not found." },
        { status: 404 }
      );
    }

    // Find this user's reservations that have expired.
    const now = new Date();

    const expiredReservations = await prisma.reservation.findMany({
      where: {
        userId: dbUser.id,
        status: "PENDING",
        expiresAt: {
          lte: now,
        },
      },
      select: {
        id: true,
        eventId: true,
        quantity: true,
      },
    });

    // Expire reservations and release their seats.
    await prisma.$transaction(async (tx) => {
      for (const reservation of expiredReservations) {
        const updated = await tx.reservation.updateMany({
          where: {
            id: reservation.id,
            status: "PENDING",
            expiresAt: {
              lte: now,
            },
          },
          data: {
            status: "EXPIRED",
          },
        });

        if (updated.count === 1) {
          await tx.event.update({
            where: {
              id: reservation.eventId,
            },
            data: {
              reservedCount: {
                decrement: reservation.quantity,
              },
            },
          });
        }
      }
    });

    // Fetch the updated bookings.
    const bookings = await prisma.reservation.findMany({
      where: {
        userId: dbUser.id,
      },
      include: {
        event: {
          select: {
            title: true,
            pricePaise: true,
          },
        },
        tickets: {
          select: {
            id: true,
            ticketNumber: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("My bookings error:", error);

    return NextResponse.json(
      { error: "Could not fetch your bookings." },
      { status: 500 }
    );
  }
}
