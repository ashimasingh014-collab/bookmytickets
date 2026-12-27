
"use client";

import { useEffect, useState } from "react";

type EventData = {
  id: string;
  title: string;
  description: string | null;
  pricePaise: number;
  capacity: number;
  bookedCount: number;
  reservedCount: number;
};

export default function BookingPage() {
  const [event, setEvent] = useState<EventData | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [reserving, setReserving] = useState(false);

  useEffect(() => {
    async function getEvent() {
      try {
        const response = await fetch("/api/events");

        if (!response.ok) {
          throw new Error("Could not load event details.");
        }

        const events: EventData[] = await response.json();

        if (events.length === 0) {
          throw new Error("No active events available.");
        }

        setEvent(events[0]);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    }

    getEvent();
  }, []);

  // Countdown timer
  useEffect(() => {
    if (!expiresAt) return;

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor(
          (new Date(expiresAt).getTime() - Date.now()) / 1000
        )
      );

      setTimeLeft(remaining);
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [expiresAt]);

  async function handleReservation() {
    if (!event || expiresAt) return;

    setReserving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          eventId: event.id,
          quantity,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Reservation failed.");
      }

      setExpiresAt(data.expiresAt);

      setMessage(
        `Success! Your ${data.quantity} ticket(s) are reserved for 5 minutes.`
      );

      // Refresh available seats
      const updatedResponse = await fetch("/api/events");

      if (updatedResponse.ok) {
        const updatedEvents: EventData[] =
          await updatedResponse.json();

        if (updatedEvents.length > 0) {
          setEvent(updatedEvents[0]);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setReserving(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading event details...
      </main>
    );
  }

  if (error && !event) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        {error}
      </main>
    );
  }

  if (!event) return null;

  const availableSeats =
    event.capacity - event.bookedCount - event.reservedCount;

  const totalPrice = (event.pricePaise / 100) * quantity;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="px-8 py-6">
        <h1 className="text-2xl font-bold text-purple-400">
          BookMyTickets
        </h1>
      </nav>

      <section className="flex flex-col items-center px-6 py-16">
        <h2 className="text-4xl font-bold mb-3">
          Book Your Tickets
        </h2>

        <p className="text-gray-400 mb-10">
          Select the number of tickets you want.
        </p>

        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 w-full max-w-lg">
          <h3 className="text-2xl font-semibold mb-3">
            {event.title}
          </h3>

          <p className="text-gray-400 mb-6">
            {event.description}
          </p>

          <div className="space-y-3 text-gray-300 mb-8">
            <p>
              Ticket Price: ₹{(event.pricePaise / 100).toFixed(0)}
            </p>

            <p>Available Seats: {availableSeats}</p>
          </div>

          <div className="mb-8">
            <p className="font-semibold mb-4">
              Number of Tickets
            </p>

            <div className="flex items-center gap-6">
              <button
                onClick={() =>
                  setQuantity((previous) => Math.max(1, previous - 1))
                }
                disabled={quantity <= 1 || reserving || !!expiresAt}
                className="bg-slate-700 hover:bg-slate-600 disabled:opacity-40 px-5 py-2 rounded-lg text-xl"
              >
                -
              </button>

              <span className="text-2xl font-bold">
                {quantity}
              </span>

              <button
                onClick={() =>
                  setQuantity((previous) =>
                    Math.min(availableSeats, previous + 1)
                  )
                }
                disabled={
                  quantity >= availableSeats ||
                  reserving ||
                  !!expiresAt
                }
                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-40 px-5 py-2 rounded-lg text-xl"
              >
                +
              </button>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-6">
            <div className="flex justify-between text-xl font-bold mb-6">
              <span>Total Amount</span>

              <span className="text-purple-400">
                ₹{totalPrice.toFixed(0)}
              </span>
            </div>

            <button
              onClick={handleReservation}
              disabled={
                availableSeats < quantity ||
                reserving ||
                !!expiresAt
              }
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 py-3 rounded-lg font-semibold"
            >
              {reserving
                ? "Reserving..."
                : expiresAt
                  ? "Reservation Created"
                  : "Continue"}
            </button>

            {error && (
              <p className="text-red-400 text-center mt-4">
                {error}
              </p>
            )}

            {message && (
              <p className="text-green-400 text-center mt-4">
                {message}
              </p>
            )}

            {expiresAt && (
              <div className="mt-6 bg-slate-800 border border-purple-500 rounded-xl p-5 text-center">
                <p className="text-gray-300 mb-2">
                  Your reservation expires in
                </p>

                <p className="text-4xl font-bold text-purple-400 tabular-nums">
                  {String(minutes).padStart(2, "0")}:
                  {String(seconds).padStart(2, "0")}
                </p>

                {timeLeft === 0 ? (
                  <p className="text-red-400 mt-3">
                    Your reservation has expired.
                  </p>
                ) : (
                  <p className="text-gray-400 text-sm mt-3">
                    Complete your payment before the timer expires.
                  </p>
                )}
              </div>
            )}

            {!expiresAt && (
              <p className="text-gray-500 text-sm text-center mt-4">
                Tickets are held for 5 minutes after successful reservation.
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
