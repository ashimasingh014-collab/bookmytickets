
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  await connection();

  try {
    const secret = process.env.CRON_SECRET;
    const authHeader = request.headers.get("authorization");

    if (!secret || authHeader !== `Bearer ${secret}`) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const now = new Date();

    const expiredReservations = await prisma.reservation.findMany({
      where: {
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

    let expiredCount = 0;
    let releasedSeats = 0;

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

          expiredCount++;
          releasedSeats += reservation.quantity;
        }
      }
    });

    return NextResponse.json({
      message: "Reservation expiry check completed.",
      expiredReservations: expiredCount,
      releasedSeats,
    });
  } catch (error) {
    console.error("Reservation expiry error:", error);

    return NextResponse.json(
      { error: "Could not expire reservations." },
      { status: 500 }
    );
  }
}
