
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type EventData = {
  id: string;
  title: string;
  description: string | null;
  pricePaise: number;
  capacity: number;
  bookedCount: number;
  reservedCount: number;
};

type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayFailureResponse = {
  error: {
    code: string;
    description: string;
    metadata: {
      payment_id?: string;
      order_id?: string;
    };
  };
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayPaymentResponse) => Promise<void>;
  modal: {
    ondismiss: () => void;
  };
  theme: {
    color: string;
  };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => {
      open: () => void;
      on: (
        event: "payment.failed",
        handler: (response: RazorpayFailureResponse) => void
      ) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
}

export default function BookingForm() {
  const router = useRouter();

  const [events, setEvents] = useState<EventData[]>([]);
  const [event, setEvent] = useState<EventData | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [reservationId, setReservationId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const [reserving, setReserving] = useState(false);
  const [paying, setPaying] = useState(false);

  // Load active events.
  useEffect(() => {
    async function getEvents() {
      try {
        const response = await fetch("/api/events", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Could not load event details.");
        }

        const fetchedEvents: EventData[] = await response.json();

        if (fetchedEvents.length === 0) {
          throw new Error("No active events available.");
        }

        setEvents(fetchedEvents);
        setEvent(fetchedEvents[0]);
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

    getEvents();
  }, []);

  // Reservation countdown.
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

  // Event selection.
  function handleEventChange(eventId: string) {
    const selectedEvent = events.find(
      (item) => item.id === eventId
    );

    if (selectedEvent) {
      setEvent(selectedEvent);
      setQuantity(1);
      setError("");
      setMessage("");
    }
  }

  // Create reservation.
  async function handleReservation() {
    if (!event || expiresAt || reserving) return;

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

      setReservationId(data.reservationId);
      setExpiresAt(data.expiresAt);

      setMessage(
        `Success! Your ${data.quantity} ticket(s) are reserved for 5 minutes.`
      );

      // Refresh availability.
      const updatedResponse = await fetch("/api/events", {
        cache: "no-store",
      });

      if (updatedResponse.ok) {
        const updatedEvents: EventData[] =
          await updatedResponse.json();

        setEvents(updatedEvents);

        const currentEvent = updatedEvents.find(
          (item) => item.id === event.id
        );

        if (currentEvent) {
          setEvent(currentEvent);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setReserving(false);
    }
  }

  // Payment checkout.
  async function handlePayment() {
    if (!reservationId || timeLeft <= 0 || paying) return;

    setPaying(true);
    setError("");
    setMessage("");

    try {
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Could not load Razorpay Checkout.");
      }

      const orderResponse = await fetch(
        "/api/payments/create-order",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            reservationId,
          }),
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.error || "Could not create payment order."
        );
      }

      const options: RazorpayOptions = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "BookMyTickets",
        description: `Tickets for ${event?.title}`,
        order_id: orderData.orderId,

        handler: async (paymentResponse) => {
          try {
            setMessage("Payment received. Verifying your payment...");

            const verifyResponse = await fetch(
              "/api/payments/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  reservationId,
                  razorpay_order_id:
                    paymentResponse.razorpay_order_id,
                  razorpay_payment_id:
                    paymentResponse.razorpay_payment_id,
                  razorpay_signature:
                    paymentResponse.razorpay_signature,
                }),
              }
            );

            const verifyData = await verifyResponse.json();

            if (!verifyResponse.ok) {
              throw new Error(
                verifyData.error || "Payment verification failed."
              );
            }

            setMessage(
              "Payment successful! Your tickets have been confirmed."
            );

            router.push("/my-bookings");
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : "Could not verify payment."
            );

            setMessage("");
          } finally {
            setPaying(false);
          }
        },

        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },

        theme: {
          color: "#9333ea",
        },
      };

      const checkout = new window.Razorpay(options);

      checkout.on("payment.failed", async (response) => {
        try {
          const paymentId = response.error.metadata.payment_id;
          const orderId = response.error.metadata.order_id;

          if (!paymentId || !orderId) {
            throw new Error(
              "Could not identify the failed payment."
            );
          }

          const failureResponse = await fetch(
            "/api/payments/failure",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                reservationId,
                razorpay_order_id: orderId,
                razorpay_payment_id: paymentId,
              }),
            }
          );

          const failureData = await failureResponse.json();

          if (!failureResponse.ok) {
            throw new Error(
              failureData.error ||
                "Could not update payment status."
            );
          }

          setError(
            "Payment failed. You can try again while your reservation is valid."
          );

          setMessage("");
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not record payment failure."
          );

          setMessage("");
        } finally {
          setPaying(false);
        }
      });

      checkout.open();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start payment."
      );

      setPaying(false);
    }
  }

  // Restart after expiry.
  function restartBooking() {
    setExpiresAt(null);
    setReservationId(null);
    setTimeLeft(0);
    setQuantity(1);
    setError("");
    setMessage("");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080817] text-white">
        <div className="text-center">
          <div className="mx-auto mb-5 h-12 w-12 animate-spin rounded-full border-4 border-purple-500/20 border-t-purple-500" />
          <p className="text-gray-400">Preparing your booking experience...</p>
        </div>
      </main>
    );
  }

  if (error && !event) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#080817] px-6 text-center text-white">
        <div className="max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-10">
          <div className="mb-4 text-5xl">🎪</div>
          <h2 className="text-2xl font-bold">Oops!</h2>
          <p className="mt-3 text-gray-400">{error}</p>
          <Link href="/" className="mt-6 inline-block rounded-xl bg-purple-600 px-6 py-3 font-semibold hover:bg-purple-500">
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  if (!event) return null;

  const availableSeats =
    event.capacity - event.bookedCount - event.reservedCount;

  const maxQuantity = Math.min(10, Math.max(1, availableSeats));
  const totalPrice = (event.pricePaise / 100) * quantity;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <main className="min-h-screen overflow-hidden bg-[#080817] text-white">
      {/* Navigation */}
      <nav className="border-b border-white/10 bg-[#080817]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-black tracking-tight">
            <span className="text-purple-400">Book</span>MyTickets
          </Link>

          <Link
            href="/my-bookings"
            className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            My Tickets
          </Link>
        </div>
      </nav>

      {/* Main content */}
      <section className="relative px-5 pb-24 pt-12 sm:pt-20">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-0 h-96 w-96 -translate-x-1/2 rounded-full bg-purple-600/15 blur-[120px]" />

        <div className="relative mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-4 py-2 text-xs font-semibold tracking-widest text-purple-300">
              <span className="h-2 w-2 rounded-full bg-purple-400" />
              YOUR EXPERIENCE STARTS HERE
            </div>

            <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
              Book Your <span className="text-purple-400">Tickets.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-400 sm:text-base">
              Pick your event, choose your seats, and get ready for an
              unforgettable experience.
            </p>
          </div>

          <div className="grid gap-7 lg:grid-cols-[1.3fr_0.7fr]">
            {/* Booking card */}
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#111124] shadow-2xl shadow-purple-950/20">
              <div className="relative flex h-40 items-center justify-center overflow-hidden bg-gradient-to-br from-purple-900 via-indigo-900 to-pink-900 sm:h-48">
                <div className="absolute inset-0 bg-black/20" />
                <div className="relative text-7xl">🎟️</div>
                <span className="absolute bottom-5 left-6 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-xs font-semibold backdrop-blur">
                  OFFICIAL EVENT BOOKING
                </span>
              </div>

              <div className="p-6 sm:p-9">
                {events.length > 1 && !expiresAt && (
                  <div className="mb-7">
                    <label
                      htmlFor="event-select"
                      className="mb-2 block text-sm font-semibold text-gray-300"
                    >
                      Select your event
                    </label>

                    <select
                      id="event-select"
                      value={event.id}
                      onChange={(e) => handleEventChange(e.target.value)}
                      disabled={reserving}
                      className="w-full rounded-xl border border-white/10 bg-[#1b1b32] p-4 text-white outline-none transition focus:border-purple-500"
                    >
                      {events.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} — ₹
                          {(item.pricePaise / 100).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="mb-7">
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-purple-400">
                    Selected event
                  </p>

                  <h2 className="text-2xl font-bold sm:text-3xl">
                    {event.title}
                  </h2>

                  {event.description && (
                    <p className="mt-3 text-sm leading-7 text-gray-400">
                      {event.description}
                    </p>
                  )}
                </div>

                <div className="mb-8 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/5 bg-white/[0.04] p-4">
                    <p className="text-xs text-gray-500">Price per ticket</p>
                    <p className="mt-2 text-xl font-bold text-purple-300">
                      ₹{(event.pricePaise / 100).toFixed(2)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/5 bg-white/[0.04] p-4">
                    <p className="text-xs text-gray-500">Available seats</p>
                    <p className="mt-2 text-xl font-bold">
                      {Math.max(0, availableSeats)}
                    </p>
                  </div>
                </div>

                <div className="mb-8 border-t border-white/10 pt-7">
                  <p className="mb-4 text-sm font-semibold text-gray-300">
                    How many tickets?
                  </p>

                  <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                    <div>
                      <p className="font-semibold">Event tickets</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Maximum 10 tickets per reservation
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={() =>
                          setQuantity((previous) =>
                            Math.max(1, previous - 1)
                          )
                        }
                        disabled={
                          quantity <= 1 || reserving || !!expiresAt
                        }
                        className="h-10 w-10 rounded-xl border border-white/10 bg-white/5 text-xl transition hover:bg-purple-600 disabled:opacity-30"
                      >
                        −
                      </button>

                      <span className="min-w-5 text-center text-xl font-bold tabular-nums">
                        {quantity}
                      </span>

                      <button
                        onClick={() =>
                          setQuantity((previous) =>
                            Math.min(maxQuantity, previous + 1)
                          )
                        }
                        disabled={
                          quantity >= maxQuantity ||
                          reserving ||
                          !!expiresAt
                        }
                        className="h-10 w-10 rounded-xl bg-purple-600 text-xl transition hover:bg-purple-500 disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Total */}
                <div className="mb-6 rounded-2xl border border-purple-400/20 bg-purple-500/[0.08] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-400">Total amount</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {quantity} × ₹{(event.pricePaise / 100).toFixed(2)}
                      </p>
                    </div>

                    <p className="text-3xl font-black text-purple-300">
                      ₹{totalPrice.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Main action */}
                {!expiresAt && (
                  <button
                    onClick={handleReservation}
                    disabled={
                      availableSeats < quantity ||
                      availableSeats <= 0 ||
                      reserving
                    }
                    className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-4 font-bold shadow-lg shadow-purple-600/20 transition hover:-translate-y-0.5 hover:from-purple-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {reserving
                      ? "Reserving your tickets..."
                      : availableSeats <= 0
                        ? "Sold Out"
                        : "Reserve My Tickets →"}
                  </button>
                )}

                {expiresAt && timeLeft > 0 && (
                  <button
                    onClick={handlePayment}
                    disabled={paying}
                    className="w-full rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 py-4 font-bold shadow-lg shadow-green-600/20 transition hover:-translate-y-0.5 hover:from-emerald-500 hover:to-green-400 disabled:opacity-50"
                  >
                    {paying ? "Processing Payment..." : "Pay Securely Now →"}
                  </button>
                )}

                {expiresAt && timeLeft <= 0 && (
                  <button
                    onClick={restartBooking}
                    className="w-full rounded-xl bg-purple-600 py-4 font-bold transition hover:bg-purple-500"
                  >
                    Start a New Reservation
                  </button>
                )}

                {/* Messages */}
                {error && (
                  <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                    {error}
                  </div>
                )}

                {message && (
                  <div className="mt-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
                    {message}
                  </div>
                )}
              </div>
            </div>

            {/* Reservation information */}
            <aside className="space-y-5">
              <div className="rounded-3xl border border-white/10 bg-[#111124] p-7">
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-lg font-bold">Reservation timer</h3>
                  <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300">
                    05 MIN HOLD
                  </span>
                </div>

                <div className="rounded-2xl border border-purple-400/20 bg-purple-500/[0.08] px-5 py-8 text-center">
                  <div className="mb-3 text-3xl">⏳</div>

                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-400">
                    Time remaining
                  </p>

                  <p className={`text-5xl font-black tabular-nums ${
                    timeLeft <= 60 && expiresAt
                      ? "text-red-400"
                      : "text-purple-300"
                  }`}>
                    {String(minutes).padStart(2, "0")}:
                    {String(seconds).padStart(2, "0")}
                  </p>

                  <p className="mt-4 text-xs leading-5 text-gray-500">
                    {expiresAt
                      ? timeLeft > 0
                        ? "Complete payment before your reservation expires."
                        : "Your reservation time has expired."
                      : "Your 5-minute timer starts after reserving tickets."}
                  </p>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-300">
                      1
                    </span>
                    <span className="text-sm text-gray-300">
                      Select your event and tickets
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-300">
                      2
                    </span>
                    <span className="text-sm text-gray-300">
                      Reserve your seats for 5 minutes
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-300">
                      3
                    </span>
                    <span className="text-sm text-gray-300">
                      Pay and receive your QR tickets
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-purple-900/40 to-indigo-900/20 p-7">
                <div className="mb-3 text-3xl">🔒</div>
                <h3 className="font-bold">Secure checkout</h3>
                <p className="mt-2 text-sm leading-6 text-gray-400">
                  Payments are processed securely through Razorpay. Your
                  confirmed tickets include unique QR codes for event entry.
                </p>
              </div>
            </aside>
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/"
              className="text-sm text-gray-500 transition hover:text-purple-300"
            >
              ← Back to homepage
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
