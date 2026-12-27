
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import LogoutButton from "@/components/LogoutButton";
import { connection } from "next/server";

export const instant = false;

export default async function Home() {
  await connection();

  const session = await auth();

  const event = await prisma.event.findFirst({
    where: {
      isActive: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const availableSeats = event
    ? event.capacity - event.bookedCount - event.reservedCount
    : 0;

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      {/* Navigation */}
      <nav className="flex justify-between items-center px-8 py-6">
        <h1 className="text-2xl font-bold text-purple-400">
          BookMyTickets
        </h1>

        <div className="flex items-center gap-4">
          {session?.user ? (
            <>
              <span className="text-gray-300">
                Welcome, {session.user.name}
              </span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="bg-purple-600 hover:bg-purple-700 px-5 py-2 rounded-lg"
              >
                Login
              </Link>

              <Link
                href="/signup"
                className="border border-purple-500 hover:bg-purple-600 px-5 py-2 rounded-lg"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center text-center px-6 py-32">
        <p className="text-purple-400 mb-4">
          YOUR FESTIVAL. YOUR EXPERIENCE.
        </p>

        {event ? (
          <>
            <h2 className="text-5xl font-bold mb-6">
              {event.title}
            </h2>

            <p className="text-gray-400 max-w-xl mb-8">
              {event.description ||
                "Get ready for an unforgettable experience. Book your tickets online and secure your seat."}
            </p>

            <div className="bg-slate-900 p-8 rounded-2xl border border-slate-700">
              <h3 className="text-2xl font-semibold mb-4">
                Event Details
              </h3>

              <p className="text-gray-400 mb-2">
                Total Seats: {event.capacity}
              </p>

              <p className="text-gray-400 mb-2">
                Available Seats: {availableSeats}
              </p>

              <p className="text-gray-400 mb-2">
                Ticket Price: ₹{(event.pricePaise / 100).toFixed(0)}
              </p>

              <p className="text-gray-400 mb-6">
                Reservation Time: 5 Minutes
              </p>

              {availableSeats > 0 ? (
                session?.user ? (
                  <Link
                    href="/book"
                    className="bg-purple-600 hover:bg-purple-700 px-8 py-3 rounded-lg font-semibold inline-block"
                  >
                    Book Your Ticket
                  </Link>
                ) : (
                  <Link
                    href="/login"
                    className="bg-purple-600 hover:bg-purple-700 px-8 py-3 rounded-lg font-semibold inline-block"
                  >
                    Login to Book
                  </Link>
                )
              ) : (
                <button
                  disabled
                  className="bg-purple-600 opacity-50 px-8 py-3 rounded-lg font-semibold"
                >
                  Sold Out
                </button>
              )}
            </div>
          </>
        ) : (
          <h2 className="text-3xl font-bold">
            No active events available right now.
          </h2>
        )}
      </section>
    </main>
  );
}
