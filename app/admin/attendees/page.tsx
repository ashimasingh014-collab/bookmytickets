
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AttendeeSearch from "./AttendeeSearch";

export const instant = false;

export default async function AttendeesPage() {
  await connection();

  const session = await auth();

  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  const attendees = await prisma.user.findMany({
    where: {
      role: "ATTENDEE",
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
    include: {
      reservations: {
        orderBy: {
          createdAt: "desc",
        },
        include: {
          event: {
            select: {
              title: true,
            },
          },
          payment: {
            select: {
              status: true,
              amountPaise: true,
            },
          },
          tickets: {
            select: {
              ticketNumber: true,
              status: true,
              checkedInAt: true,
            },
          },
        },
      },
    },
  });

  const totalAttendees = await prisma.user.count({
    where: {
      role: "ATTENDEE",
    },
  });

  const totalBookings = await prisma.reservation.count({
    where: {
      user: {
        role: "ATTENDEE",
      },
    },
  });

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-purple-400">
            BookMyTickets Admin
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Attendee Management
          </h1>

          <p className="mt-2 text-slate-400">
            View registered attendees, bookings, payments and tickets.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">
              Total Attendees
            </p>
            <p className="mt-2 text-3xl font-bold">
              {totalAttendees}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <p className="text-sm text-slate-400">
              Total Bookings
            </p>
            <p className="mt-2 text-3xl font-bold">
              {totalBookings}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <AttendeeSearch attendees={attendees} />
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Showing the latest 100 attendees. Search works within these results.
        </p>

      </div>
    </main>
  );
}
