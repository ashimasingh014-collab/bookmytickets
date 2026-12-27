
"use client";

import { useEffect, useState } from "react";

type Booking = {
  id: string;
  quantity: number;
  status: string;
  createdAt: string;
  expiresAt: string;

  event: {
    title: string;
    pricePaise: number;
  };

  tickets: {
    id: string;
    ticketNumber: number;
    status: string;
  }[];
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [ticketImages, setTicketImages] = useState<
    Record<string, string>
  >({});

  const [ticketErrors, setTicketErrors] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    async function fetchBookings() {
      try {
        const response = await fetch("/api/my-bookings");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Could not load bookings.");
        }

        setBookings(data.bookings);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchBookings();
  }, []);

  function getStatusColor(status: string) {
    switch (status) {
      case "CONFIRMED":
        return "text-green-400";
      case "PENDING":
        return "text-yellow-400";
      case "EXPIRED":
        return "text-red-400";
      case "CANCELLED":
        return "text-gray-400";
      case "USED":
        return "text-purple-400";
      default:
        return "text-gray-300";
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="px-8 py-6 border-b border-slate-800">
        <a
          href="/"
          className="text-2xl font-bold text-purple-400"
        >
          BookMyTickets
        </a>
      </nav>

      <section className="max-w-5xl mx-auto px-6 py-12">
        <h1 className="text-4xl font-bold mb-3">
          My Bookings
        </h1>

        <p className="text-gray-400 mb-10">
          View all your ticket reservations here.
        </p>

        {loading && (
          <p className="text-gray-400">
            Loading your bookings...
          </p>
        )}

        {error && (
          <p className="text-red-400">{error}</p>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="bg-slate-900 rounded-xl p-8 text-center">
            <p className="text-gray-300 text-lg">
              You haven't made any bookings yet.
            </p>

            <a
              href="/"
              className="inline-block mt-5 bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-lg"
            >
              Explore Events
            </a>
          </div>
        )}

        <div className="space-y-5">
          {bookings.map((booking) => (
            <div
              key={booking.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6"
            >
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                <div>
                  <h2 className="text-xl font-semibold">
                    {booking.event.title}
                  </h2>

                  <p className="text-gray-400 mt-2">
                    Booking ID: {booking.id}
                  </p>
                </div>

                <span
                  className={`font-semibold ${getStatusColor(
                    booking.status
                  )}`}
                >
                  {booking.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-5 mt-6">
                <div>
                  <p className="text-gray-400 text-sm">
                    Tickets
                  </p>
                  <p className="font-semibold mt-1">
                    {booking.quantity}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 text-sm">
                    Total Amount
                  </p>
                  <p className="font-semibold mt-1">
                    ₹
                    {(
                      (booking.event.pricePaise *
                        booking.quantity) /
                      100
                    ).toFixed(2)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-400 text-sm">
                    Booking Date
                  </p>
                  <p className="font-semibold mt-1">
                    {new Date(
                      booking.createdAt
                    ).toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>

              {booking.status === "PENDING" && (
                <p className="text-yellow-400 text-sm mt-5">
                  Reservation pending. Complete payment before{" "}
                  {new Date(
                    booking.expiresAt
                  ).toLocaleString("en-IN")}.
                </p>
              )}

              {booking.status === "EXPIRED" && (
                <p className="text-red-400 text-sm mt-5">
                  This reservation has expired.
                </p>
              )}

              {booking.status === "CONFIRMED" && (
                <div className="mt-6 border-t border-slate-700 pt-5">
                  <h3 className="text-lg font-semibold mb-4">
                    Your Tickets
                  </h3>

                  {booking.tickets.length === 0 ? (
                    <p className="text-gray-400 text-sm">
                      Tickets have not been generated yet.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {booking.tickets.map((ticket) => (
                        <div
                          key={ticket.id}
                          className="bg-slate-800 rounded-lg p-4"
                        >
                          <div className="flex justify-between items-center">
                            <p className="font-semibold">
                              Ticket #{ticket.ticketNumber}
                            </p>

                            <span
                              className={getStatusColor(
                                ticket.status
                              )}
                            >
                              {ticket.status}
                            </span>
                          </div>

                          {ticketImages[ticket.id] && (
                            <img
                              src={ticketImages[ticket.id]}
                              alt={`QR code for ticket ${ticket.ticketNumber}`}
                              className="w-48 h-48 mt-4 bg-white p-2 rounded-lg"
                            />
                          )}

                          {ticketErrors[ticket.id] && (
                            <p className="text-red-400 text-sm mt-3">
                              {ticketErrors[ticket.id]}
                            </p>
                          )}

                          <button
                            onClick={async () => {
                              try {
                                setTicketErrors((previous) => ({
                                  ...previous,
                                  [ticket.id]: "",
                                }));

                                const response = await fetch(
                                  `/api/tickets/${ticket.id}`
                                );

                                const data = await response.json();

                                if (!response.ok) {
                                  throw new Error(
                                    data.error || "Could not load ticket."
                                  );
                                }

                                setTicketImages((previous) => ({
                                  ...previous,
                                  [ticket.id]: data.qrImage,
                                }));
                              } catch (err) {
                                setTicketErrors((previous) => ({
                                  ...previous,
                                  [ticket.id]:
                                    err instanceof Error
                                      ? err.message
                                      : "Something went wrong.",
                                }));
                              }
                            }}
                            className="mt-4 bg-purple-600 hover:bg-purple-700 px-5 py-2 rounded-lg"
                          >
                            View QR Ticket
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
