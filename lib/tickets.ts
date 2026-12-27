import { prisma } from "@/lib/prisma";
import { generateTicketToken } from "@/lib/ticket-token";

export async function generateTickets(reservationId: string) {
  return await prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findUnique({
      where: { id: reservationId },
      include: { tickets: true },
    });

    if (!reservation) {
      throw new Error("Reservation not found.");
    }

    if (reservation.status !== "CONFIRMED") {
      throw new Error("Reservation is not confirmed.");
    }

    // Prevent duplicate ticket generation
    if (reservation.tickets.length > 0) {
      return reservation.tickets;
    }

    const tickets = [];

    for (let i = 1; i <= reservation.quantity; i++) {
      const ticket = await tx.ticket.create({
        data: {
          reservationId: reservation.id,
          ticketNumber: i,
          qrCode: generateTicketToken(),
        },
      });

      tickets.push(ticket);
    }

    return tickets;
  });
}