
import { connection } from "next/server";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const instant = false;

export default async function AttendeeDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const session = await auth();

  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  const { id } = await params;

  const attendee = await prisma.user.findUnique({
    where: {
      id,
      role: "ATTENDEE",
    },
    include: {
      reservations: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          event: {
            select: {
              title: true,
              startsAt: true,
              venue: true,
            },
          },
          payment: {
            select: {
              status: true,
              amountPaise: true,
              razorpayPaymentId: true,
            },
          },
          tickets: {
            orderBy: {
              ticketNumber: "asc",
            },
            select: {
              id: true,
              ticketNumber: true,
              status: true,
              checkedInAt: true,
            },
          },
        },
      },
    },
  });

  if (!attendee) notFound();

  const totalTickets = attendee.reservations.reduce(
    (total, reservation) => total + reservation.tickets.length,
    0
  );

  const checkedInTickets = attendee.reservations.reduce(
    (total, reservation) =>
      total +
      reservation.tickets.filter((ticket) => ticket.status === "USED").length,
    0
  );

  const totalPaid = attendee.reservations.reduce(
    (total, reservation) =>
      total +
      (reservation.payment?.status === "SUCCESS"
        ? reservation.payment.amountPaise
        : 0),
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl">

        <a
          href="/admin/attendees"
          className="text-sm text-purple-400 hover:text-purple-300"
        >
          ← Back to Attendees
        </a>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <p className="text-sm font-semibold uppercase tracking-widest text-purple-400">
            Attendee Profile
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            {attendee.name || "Unnamed Attendee"}
          </h1>

          <p className="mt-2 text-slate-400">
            {attendee.email}
          </p>

          <p className="mt-4 text-sm text-slate-500">
            Registered: {attendee.createdAt.toLocaleDateString("en-IN")}
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Bookings</p>
            <p className="mt-2 text-3xl font-bold">
              {attendee.reservations.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Tickets</p>
            <p className="mt-2 text-3xl font-bold">
              {totalTickets}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <p className="text-sm text-slate-400">Total Paid</p>
            <p className="mt-2 text-3xl font-bold">
              ₹{(totalPaid / 100).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-bold">
            Check-in Summary
          </h2>

          <p className="mt-3 text-slate-300">
            {checkedInTickets} of {totalTickets} tickets checked in
          </p>

          <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-green-500"
              style={{
                width: `${
                  totalTickets > 0
                    ? (checkedInTickets / totalTickets) * 100
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="mt-8">
          <h2 className="mb-4 text-2xl font-bold">
            Booking History
          </h2>

          {attendee.reservations.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
              This attendee has no bookings yet.
            </div>
          ) : (
            <div className="space-y-5">
              {attendee.reservations.map((reservation) => (
                <div
                  key={reservation.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">
                        {reservation.event.title}
                      </h3>

                      <p className="mt-1 text-sm text-slate-400">
                        Booked: {reservation.createdAt.toLocaleDateString("en-IN")}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        Quantity: {reservation.quantity}
                      </p>

                      {reservation.event.venue && (
                        <p className="mt-1 text-sm text-slate-400">
                          Venue: {reservation.event.venue}
                        </p>
                      )}

                      {reservation.event.startsAt && (
                        <p className="mt-1 text-sm text-slate-400">
                          Event date: {reservation.event.startsAt.toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>

                    <span className="rounded-full bg-slate-800 px-3 py-1 text-sm">
                      {reservation.status}
                    </span>
                  </div>

                  <div className="mt-5 border-t border-slate-800 pt-4">
                    <h4 className="font-semibold">Payment Details</h4>

                    <p className="mt-2 text-sm text-slate-300">
                      Status: {reservation.payment?.status || "No payment"}
                    </p>

                    <p className="mt-1 text-sm text-slate-300">
                      Amount:{" "}
                      {reservation.payment
                        ? `₹${(reservation.payment.amountPaise / 100).toFixed(2)}`
                        : "—"}
                    </p>

                    {reservation.payment?.razorpayPaymentId && (
                      <p className="mt-1 break-all text-xs text-slate-500">
                        Payment ID: {reservation.payment.razorpayPaymentId}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 border-t border-slate-800 pt-4">
                    <h4 className="font-semibold">Tickets</h4>

                    {reservation.tickets.length === 0 ? (
                      <p className="mt-2 text-sm text-slate-400">
                        No tickets generated.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {reservation.tickets.map((ticket) => (
                          <div
                            key={ticket.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-800/70 p-4"
                          >
                            <div>
                              <p className="font-semibold">
                                Ticket #{ticket.ticketNumber}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {ticket.checkedInAt
                                  ? `Checked in: ${ticket.checkedInAt.toLocaleString("en-IN")}`
                                  : "Not checked in"}
                              </p>
                            </div>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                ticket.status === "USED"
                                  ? "bg-green-900 text-green-300"
                                  : ticket.status === "VALID"
                                  ? "bg-blue-900 text-blue-300"
                                  : "bg-red-900 text-red-300"
                              }`}
                            >
                              {ticket.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </main>
  );
}
