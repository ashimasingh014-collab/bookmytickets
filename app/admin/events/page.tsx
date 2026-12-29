
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import EventStatusButton from "./EventStatusButton";

export const instant = false;

export default async function AdminEventsPage() {
  await connection();

  const session = await auth();

  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  const events = await prisma.event.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { reservations: true },
      },
    },
  });

  const totalEvents = events.length;
  const activeEvents = events.filter((event) => event.isActive).length;
  const totalCapacity = events.reduce(
    (sum, event) => sum + event.capacity,
    0
  );

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-7xl">
        <a
          href="/admin"
          className="text-sm text-purple-400 hover:text-purple-300"
        >
          ← Back to Dashboard
        </a>

        <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold">Event Management</h1>
            <p className="mt-2 text-slate-400">
              Create and manage your college fest events.
            </p>
          </div>

          <a
            href="/admin/events/new"
            className="rounded-xl bg-purple-600 px-5 py-3 text-center font-semibold hover:bg-purple-500"
          >
            + Create Event
          </a>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Total Events</p>
            <p className="mt-2 text-3xl font-bold">{totalEvents}</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Active Events</p>
            <p className="mt-2 text-3xl font-bold text-green-400">
              {activeEvents}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">Total Ticket Capacity</p>
            <p className="mt-2 text-3xl font-bold">{totalCapacity}</p>
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 p-6">
            <h2 className="text-xl font-semibold">All Events</h2>
          </div>

          {events.length === 0 ? (
            <div className="p-10 text-center text-slate-400">
              No events found. Create your first event!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300">
                  <tr>
                    <th className="p-4">Event</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Capacity</th>
                    <th className="p-4">Reservations</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Created</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {events.map((event) => (
                    <tr
                      key={event.id}
                      className="border-t border-slate-800"
                    >
                      <td className="p-4">
                        <p className="font-semibold">{event.title}</p>
                        <p className="mt-1 text-xs text-slate-400">
                          {event.venue || "Venue not specified"}
                        </p>
                      </td>

                      <td className="p-4">
                        ₹{(event.pricePaise / 100).toFixed(2)}
                      </td>

                      <td className="p-4">{event.capacity}</td>

                      <td className="p-4">
                        {event._count.reservations}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            event.isActive
                              ? "bg-green-500/15 text-green-400"
                              : "bg-red-500/15 text-red-400"
                          }`}
                        >
                          {event.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="p-4 text-slate-400">
                        {event.createdAt.toLocaleDateString("en-IN")}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-col items-start gap-3">
                          <a
                            href={`/admin/events/${event.id}/edit`}
                            className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold hover:bg-purple-500"
                          >
                            Edit
                          </a>

                          <EventStatusButton
                            eventId={event.id}
                            isActive={event.isActive}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
