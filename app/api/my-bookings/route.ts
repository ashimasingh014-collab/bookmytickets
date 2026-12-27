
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
