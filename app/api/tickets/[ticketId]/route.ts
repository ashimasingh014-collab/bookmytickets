
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { generateTicketQR } from "@/lib/qr";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  await connection();

  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    const { ticketId } = await params;

    const ticket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        reservation: {
          user: {
            email: session.user.email,
          },
          status: "CONFIRMED",
        },
      },
      include: {
        reservation: {
          include: {
            event: {
              select: {
                title: true,
              },
            },
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { error: "Ticket not found or access denied." },
        { status: 404 }
      );
    }

    const qrImage = await generateTicketQR(ticket.qrCode);

    return NextResponse.json({
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      status: ticket.status,
      eventTitle: ticket.reservation.event.title,
      qrImage,
    });
  } catch (error) {
    console.error("Ticket fetch error:", error);

    return NextResponse.json(
      { error: "Could not load ticket." },
      { status: 500 }
    );
  }
}
