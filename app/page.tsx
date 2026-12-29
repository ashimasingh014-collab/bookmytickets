
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import LogoutButton from "@/components/LogoutButton";
import { connection } from "next/server";

export const instant = false;

export default async function Home() {
  await connection();

  const session = await auth();

  const events = await prisma.event.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });

  const featuredEvent = events[0];

  const availableSeats = featuredEvent
    ? featuredEvent.capacity -
      featuredEvent.bookedCount -
      featuredEvent.reservedCount
    : 0;

  return (
    <main className="min-h-screen overflow-hidden bg-[#080817] text-white">
      {/* Navigation */}
      <nav className="sticky top-0 z-20 border-b border-white/10 bg-[#080817]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-2xl font-black tracking-tight">
            <span className="text-purple-400">Book</span>MyTickets
            <span className="ml-2 text-xs font-medium text-gray-500">
              EVENTS
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {session?.user ? (
              <>
                <span className="hidden text-sm text-gray-300 sm:inline">
                  Welcome, {session.user.name || "Attendee"}
                </span>
                {session.user.role === "ADMIN" && (
                  <Link
                    href="/admin"
                    className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-200 transition hover:bg-white/10"
                  >
                    Admin
                  </Link>
                )}
                <LogoutButton />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl px-4 py-2 text-sm text-gray-300 transition hover:text-white"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold transition hover:bg-purple-500"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative px-6 pb-24 pt-24 sm:pt-32">
        <div className="pointer-events-none absolute left-1/2 top-0 -z-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-purple-600/15 blur-[140px]" />

        <div className="relative mx-auto max-w-5xl text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-4 py-2 text-sm text-purple-300">
            <span className="h-2 w-2 rounded-full bg-purple-400" />
            YOUR NEXT EXPERIENCE STARTS HERE
          </div>

          <h1 className="text-5xl font-black leading-tight tracking-tight sm:text-7xl lg:text-8xl">
            Make Memories.
            <span className="block bg-gradient-to-r from-purple-400 via-pink-400 to-purple-300 bg-clip-text text-transparent">
              Not Just Plans.
            </span>
          </h1>

          <p className="mx-auto mt-8 max-w-2xl text-base leading-8 text-gray-400 sm:text-lg">
            Discover exciting college events, reserve your seats, and get
            your digital tickets in just a few clicks.
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href={session?.user ? "/book" : "/signup"}
              className="rounded-xl bg-purple-600 px-8 py-4 font-bold shadow-lg shadow-purple-600/20 transition hover:-translate-y-1 hover:bg-purple-500"
            >
              Explore Events →
            </Link>

            {session?.user ? (
              <Link
                href="/my-bookings"
                className="rounded-xl border border-white/15 px-8 py-4 font-semibold text-gray-200 transition hover:bg-white/10"
              >
                My Tickets
              </Link>
            ) : (
              <Link
                href="/login"
                className="rounded-xl border border-white/15 px-8 py-4 font-semibold text-gray-200 transition hover:bg-white/10"
              >
                I have an account
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto grid max-w-6xl gap-4 px-6 pb-20 sm:grid-cols-3">
        {[
          {
            icon: "🎟️",
            title: "Easy Booking",
            description: "Reserve your favourite event in a few clicks.",
          },
          {
            icon: "⚡",
            title: "Quick Checkout",
            description: "Secure online payments with Razorpay.",
          },
          {
            icon: "📱",
            title: "Digital Tickets",
            description: "Get unique QR tickets for easy entry.",
          },
        ].map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-7 transition hover:border-purple-400/40 hover:bg-white/[0.06]"
          >
            <div className="mb-4 text-3xl">{feature.icon}</div>
            <h3 className="mb-2 text-lg font-bold">{feature.title}</h3>
            <p className="text-sm leading-6 text-gray-400">
              {feature.description}
            </p>
          </div>
        ))}
      </section>

      {/* Featured event */}
      <section className="mx-auto max-w-6xl px-6 pb-28">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-purple-400">
              Don't miss out
            </p>
            <h2 className="text-3xl font-black sm:text-4xl">
              Upcoming Events
            </h2>
          </div>

          <span className="text-sm text-gray-500">
            {events.length} active {events.length === 1 ? "event" : "events"}
          </span>
        </div>

        {events.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2">
            {events.map((event, index) => {
              const seats =
                event.capacity - event.bookedCount - event.reservedCount;

              return (
                <div
                  key={event.id}
                  className="group overflow-hidden rounded-3xl border border-white/10 bg-[#111124] transition hover:-translate-y-1 hover:border-purple-400/40"
                >
                  <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-purple-900 via-indigo-900 to-pink-900">
                    <div className="absolute inset-0 bg-black/20" />
                    <span className="relative text-6xl transition group-hover:scale-110">
                      {index % 3 === 0
                        ? "🎭"
                        : index % 3 === 1
                          ? "🎶"
                          : "🎉"}
                    </span>
                    <span className="absolute left-5 top-5 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-xs font-semibold backdrop-blur">
                      LIVE EVENT
                    </span>
                  </div>

                  <div className="p-7">
                    <h3 className="text-2xl font-bold">{event.title}</h3>

                    <p className="mt-3 min-h-12 text-sm leading-6 text-gray-400">
                      {event.description ||
                        "Get ready for an unforgettable experience. Secure your seat today!"}
                    </p>

                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-white/[0.04] p-4">
                        <p className="text-xs text-gray-500">Ticket Price</p>
                        <p className="mt-1 text-xl font-bold text-purple-300">
                          ₹{(event.pricePaise / 100).toFixed(0)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white/[0.04] p-4">
                        <p className="text-xs text-gray-500">Seats Available</p>
                        <p className="mt-1 text-xl font-bold">
                          {Math.max(0, seats)}
                        </p>
                      </div>
                    </div>

                    {event.venue && (
                      <p className="mt-4 text-sm text-gray-400">
                        📍 {event.venue}
                      </p>
                    )}

                    <div className="mt-6">
                      {seats > 0 ? (
                        <Link
                          href={session?.user ? "/book" : "/login"}
                          className="block rounded-xl bg-purple-600 px-5 py-3 text-center font-semibold transition hover:bg-purple-500"
                        >
                          {session?.user ? "Book Your Tickets →" : "Login to Book →"}
                        </Link>
                      ) : (
                        <button
                          disabled
                          className="w-full cursor-not-allowed rounded-xl bg-gray-700 px-5 py-3 font-semibold text-gray-400"
                        >
                          Sold Out
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center">
            <div className="mb-4 text-5xl">🎪</div>
            <h3 className="text-xl font-bold">Something exciting is coming!</h3>
            <p className="mt-2 text-gray-400">
              There are no active events right now. Check back soon.
            </p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-gray-500 sm:flex-row">
          <p>
            © {new Date().getFullYear()} BookMyTickets. All rights reserved.
          </p>
          <p>Made for unforgettable campus experiences 💜</p>
        </div>
      </footer>
    </main>
  );
}
