
"use client";

import Link from "next/link";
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

  const [ticketLoading, setTicketLoading] = useState<
    Record<string, boolean>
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
          err instanceof Error
            ? err.message
            : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    fetchBookings();
  }, []);

  function getStatusStyle(status: string) {
    switch (status) {
      case "CONFIRMED":
      case "VALID":
        return "bg-green-500/10 text-green-400 border-green-500/20";

      case "PENDING":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

      case "EXPIRED":
      case "CANCELLED":
      case "FAILED":
        return "bg-red-500/10 text-red-400 border-red-500/20";

      case "USED":
        return "bg-purple-500/10 text-purple-300 border-purple-500/20";

      default:
        return "bg-slate-700/50 text-gray-300 border-slate-600";
    }
  }

  async function loadTicket(ticketId: string) {
    try {
      setTicketLoading((previous) => ({
        ...previous,
        [ticketId]: true,
      }));

      setTicketErrors((previous) => ({
        ...previous,
        [ticketId]: "",
      }));

      const response = await fetch(`/api/tickets/${ticketId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load ticket.");
      }

      setTicketImages((previous) => ({
        ...previous,
        [ticketId]: data.qrImage,
      }));
    } catch (err) {
      setTicketErrors((previous) => ({
        ...previous,
        [ticketId]:
          err instanceof Error
            ? err.message
            : "Something went wrong.",
      }));
    } finally {
      setTicketLoading((previous) => ({
        ...previous,
        [ticketId]: false,
      }));
    }
  }

  return (
    <main className="min-h-screen bg-[#080817] text-white">
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-700/15 blur-[120px] rounded-full" />
        <div className="absolute top-[500px] -left-40 w-96 h-96 bg-indigo-600/10 blur-[120px] rounded-full" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 border-b border-white/10 bg-[#080817]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link
            href="/"
            className="text-2xl font-extrabold tracking-tight"
          >
            <span className="text-purple-400">BookMy</span>
            <span className="text-white">Tickets</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/book"
              className="hidden sm:inline-flex text-sm text-gray-300 hover:text-white transition"
            >
              Book Tickets
            </Link>

            <Link
              href="/"
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-300 hover:bg-white/10 hover:text-white transition"
            >
              Home
            </Link>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 py-12 sm:py-16">
        <div className="mb-10">
          <p className="text-purple-400 text-sm font-semibold uppercase tracking-[0.2em] mb-3">
            Your Account
          </p>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
            My Bookings
            <span className="text-purple-400">.</span>
          </h1>

          <p className="text-gray-400 mt-4 max-w-xl leading-relaxed">
            All your reservations and digital tickets, together in one place.
          </p>
        </div>

        {/* Booking summary */}
        {!loading && !error && bookings.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <p className="text-gray-400 text-sm">Total Bookings</p>
              <p className="text-3xl font-bold mt-2">
                {bookings.length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <p className="text-gray-400 text-sm">Confirmed</p>
              <p className="text-3xl font-bold text-green-400 mt-2">
                {bookings.filter(
                  (booking) => booking.status === "CONFIRMED"
                ).length}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
              <p className="text-gray-400 text-sm">Tickets Generated</p>
              <p className="text-3xl font-bold text-purple-400 mt-2">
                {bookings.reduce(
                  (total, booking) =>
                    total + booking.tickets.length,
                  0
                )}
              </p>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center">
            <div className="w-10 h-10 border-4 border-purple-500/30 border-t-purple-400 rounded-full animate-spin mx-auto mb-5" />
            <p className="text-gray-300">
              Loading your bookings...
            </p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6">
            <p className="font-semibold text-red-400">
              Unable to load bookings
            </p>
            <p className="text-sm text-gray-300 mt-2">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-red-500/20 px-5 py-2 text-sm text-red-300 hover:bg-red-500/30 transition"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && bookings.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 sm:p-16 text-center">
            <div className="w-20 h-20 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-6">
              <span className="text-4xl">🎟️</span>
            </div>

            <h2 className="text-2xl font-bold">
              No bookings yet
            </h2>

            <p className="text-gray-400 mt-3 max-w-md mx-auto">
              Your next unforgettable college fest experience is waiting.
              Explore the available events and grab your tickets!
            </p>

            <Link
              href="/"
              className="inline-flex mt-7 rounded-xl bg-purple-600 hover:bg-purple-500 px-7 py-3 font-semibold transition shadow-lg shadow-purple-900/30"
            >
              Explore Events
            </Link>
          </div>
        )}

        {/* Booking cards */}
        {!loading && !error && bookings.length > 0 && (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <article
                key={booking.id}
                className="rounded-3xl border border-white/10 bg-white/[0.04] overflow-hidden shadow-xl shadow-black/10"
              >
                {/* Booking header */}
                <div className="p-6 sm:p-7">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-widest text-purple-400 font-semibold mb-2">
                        Event Reservation
                      </p>

                      <h2 className="text-xl sm:text-2xl font-bold">
                        {booking.event.title}
                      </h2>

                      <p className="text-gray-500 text-xs mt-3 break-all">
                        Booking ID: {booking.id}
                      </p>
                    </div>

                    <span
                      className={`self-start rounded-full border px-4 py-2 text-xs font-bold tracking-wide ${getStatusStyle(
                        booking.status
                      )}`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  {/* Booking information */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-5 mt-7">
                    <div className="rounded-xl bg-black/20 p-4">
                      <p className="text-gray-500 text-xs uppercase tracking-wider">
                        Tickets
                      </p>
                      <p className="text-xl font-bold mt-2">
                        {booking.quantity}
                      </p>
                    </div>

                    <div className="rounded-xl bg-black/20 p-4">
                      <p className="text-gray-500 text-xs uppercase tracking-wider">
                        Total Amount
                      </p>
                      <p className="text-xl font-bold mt-2 text-purple-300">
                        ₹
                        {(
                          (booking.event.pricePaise *
                            booking.quantity) /
                          100
                        ).toFixed(2)}
                      </p>
                    </div>

                    <div className="col-span-2 md:col-span-1 rounded-xl bg-black/20 p-4">
                      <p className="text-gray-500 text-xs uppercase tracking-wider">
                        Booking Date
                      </p>
                      <p className="text-base font-semibold mt-2">
                        {new Date(
                          booking.createdAt
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                  </div>

                  {/* Pending information */}
                  {booking.status === "PENDING" && (
                    <div className="mt-6 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
                      <p className="text-yellow-400 font-semibold text-sm">
                        Payment pending
                      </p>
                      <p className="text-gray-400 text-sm mt-2">
                        Complete your payment before{" "}
                        {new Date(
                          booking.expiresAt
                        ).toLocaleString("en-IN")}.
                      </p>
                    </div>
                  )}

                  {booking.status === "EXPIRED" && (
                    <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/5 p-4">
                      <p className="text-red-400 text-sm font-medium">
                        This reservation has expired. Please make a new
                        reservation if you still want tickets.
                      </p>
                    </div>
                  )}

                  {booking.status === "CANCELLED" && (
                    <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="text-gray-400 text-sm">
                        This reservation has been cancelled.
                      </p>
                    </div>
                  )}
                </div>

                {/* Tickets */}
                {booking.status === "CONFIRMED" && (
                  <div className="border-t border-white/10 bg-black/10 p-6 sm:p-7">
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <div>
                        <p className="text-xs uppercase tracking-widest text-purple-400 font-semibold">
                          Digital Passes
                        </p>
                        <h3 className="text-xl font-bold mt-1">
                          Your Tickets
                        </h3>
                      </div>

                      <span className="text-xs text-gray-400">
                        {booking.tickets.length} ticket(s)
                      </span>
                    </div>

                    {booking.tickets.length === 0 ? (
                      <p className="text-gray-400 text-sm">
                        Tickets have not been generated yet.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {booking.tickets.map((ticket) => (
                          <div
                            key={ticket.id}
                            className="rounded-2xl border border-white/10 bg-[#111124] p-5"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider">
                                  Digital Ticket
                                </p>
                                <p className="font-bold text-lg mt-1">
                                  Ticket #{ticket.ticketNumber}
                                </p>
                              </div>

                              <span
                                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
                                  ticket.status
                                )}`}
                              >
                                {ticket.status}
                              </span>
                            </div>

                            {/* QR image */}
                            {ticketImages[ticket.id] && (
                              <div className="mt-5 rounded-xl bg-white p-4 flex flex-col items-center">
                                <img
                                  src={ticketImages[ticket.id]}
                                  alt={`QR code for ticket ${ticket.ticketNumber}`}
                                  className="w-48 h-48 object-contain"
                                />
                                <p className="text-gray-600 text-xs mt-2 text-center">
                                  Show this QR code at the event entrance
                                </p>
                              </div>
                            )}

                            {/* Ticket error */}
                            {ticketErrors[ticket.id] && (
                              <p className="text-red-400 text-sm mt-3">
                                {ticketErrors[ticket.id]}
                              </p>
                            )}

                            <button
                              onClick={() => loadTicket(ticket.id)}
                              disabled={ticketLoading[ticket.id]}
                              className="w-full mt-5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-3 text-sm font-semibold transition"
                            >
                              {ticketLoading[ticket.id]
                                ? "Loading QR Ticket..."
                                : ticketImages[ticket.id]
                                  ? "Refresh QR Ticket"
                                  : "View QR Ticket"}
                            </button>

                            {ticket.status === "USED" && (
                              <p className="text-purple-300 text-xs mt-3 text-center">
                                This ticket has already been checked in.
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 mt-12">
        <div className="max-w-6xl mx-auto px-6 py-7 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-gray-500 text-sm">
            © 2026 BookMyTickets
          </p>
          <p className="text-gray-500 text-sm">
            Made for unforgettable experiences 💜
          </p>
        </div>
      </footer>
    </main>
  );
}
