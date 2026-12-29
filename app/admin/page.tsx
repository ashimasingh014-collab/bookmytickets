
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { connection } from "next/server";

export const instant = false;

export default async function AdminDashboard() {
  await connection();

  const session = await auth();

  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  const [
    totalBookings,
    confirmedBookings,
    pendingBookings,
    totalTickets,
    successfulPayments,
    pendingPayments,
    failedPayments,
    usedTickets,
    recentBookings,
  ] = await Promise.all([
    prisma.reservation.count(),
    prisma.reservation.count({ where: { status: "CONFIRMED" } }),
    prisma.reservation.count({ where: { status: "PENDING" } }),
    prisma.ticket.count({
      where: { status: { in: ["VALID", "USED"] } },
    }),
    prisma.payment.aggregate({
      where: { status: "SUCCESS" },
      _sum: { amountPaise: true },
    }),
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.payment.count({ where: { status: "FAILED" } }),
    prisma.ticket.count({ where: { status: "USED" } }),
    prisma.reservation.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: { select: { name: true, email: true } },
        event: { select: { title: true } },
        payment: {
          select: { status: true, amountPaise: true },
        },
      },
    }),
  ]);

  const revenue = (successfulPayments._sum.amountPaise || 0) / 100;
  const checkInRate =
    totalTickets > 0
      ? Math.round((usedTickets / totalTickets) * 100)
      : 0;

  const stats = [
    {
      title: "Total Bookings",
      value: totalBookings,
      description: "All reservations",
      icon: "📋",
    },
    {
      title: "Confirmed Bookings",
      value: confirmedBookings,
      description: "Successfully confirmed",
      icon: "✅",
    },
    {
      title: "Tickets Sold",
      value: totalTickets,
      description: "Valid and used tickets",
      icon: "🎟️",
    },
    {
      title: "Total Revenue",
      value: `₹${revenue.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
      })}`,
      description: "Successful payments",
      icon: "💰",
    },
    {
      title: "Pending Payments",
      value: pendingPayments,
      description: "Awaiting payment",
      icon: "⏳",
    },
    {
      title: "Failed Payments",
      value: failedPayments,
      description: "Unsuccessful payments",
      icon: "⚠️",
    },
  ];

  function statusStyle(status: string) {
    switch (status) {
      case "CONFIRMED":
      case "SUCCESS":
        return "border-green-500/20 bg-green-500/10 text-green-400";
      case "PENDING":
        return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";
      case "FAILED":
      case "EXPIRED":
        return "border-red-500/20 bg-red-500/10 text-red-400";
      case "CANCELLED":
        return "border-slate-500/20 bg-slate-500/10 text-slate-400";
      default:
        return "border-slate-500/20 bg-slate-500/10 text-slate-300";
    }
  }

  const quickLinks = [
    {
      title: "Manage Events",
      description: "Create, edit and manage your events.",
      href: "/admin/events",
      icon: "🎪",
    },
    {
      title: "Manage Attendees",
      description: "View attendee profiles and bookings.",
      href: "/admin/attendees",
      icon: "👥",
    },
    {
      title: "Scan Tickets",
      description: "Verify QR tickets at the event.",
      href: "/admin/check-in",
      icon: "📷",
    },
  ];

  return (
    <main className="min-h-screen bg-[#080817] text-white">
      <nav className="sticky top-0 z-20 border-b border-white/10 bg-[#080817]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="text-xl font-extrabold tracking-tight">
            <span className="text-purple-400">BookMy</span>Tickets
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-300 sm:inline-block">
              ADMIN PANEL
            </span>
            <Link
              href="/"
              className="rounded-xl border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-purple-400 hover:text-white"
            >
              View Website
            </Link>
          </div>
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
        <section className="relative overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-950 via-[#17102f] to-slate-950 p-7 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-purple-500/20 blur-3xl" />

          <div className="relative">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-purple-300">
              Event Management
            </p>

            <h1 className="mt-4 text-3xl font-black tracking-tight sm:text-5xl">
              Admin Dashboard
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">
              Welcome back, {session.user.name || "Admin"}.
              Here's an overview of your ticket bookings,
              payments and event check-ins.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/admin/events"
                className="rounded-xl bg-purple-600 px-5 py-3 text-sm font-bold transition hover:bg-purple-500"
              >
                Manage Events →
              </Link>
              <Link
                href="/admin/check-in"
                className="rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-bold transition hover:bg-white/10"
              >
                Open QR Scanner
              </Link>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <div className="mb-5">
            <h2 className="text-xl font-bold">Dashboard Overview</h2>
            <p className="mt-1 text-sm text-slate-400">
              Your booking and payment statistics.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.title}
                className="group rounded-2xl border border-white/10 bg-slate-900/70 p-6 transition duration-300 hover:-translate-y-1 hover:border-purple-500/40 hover:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-400">
                    {stat.title}
                  </p>
                  <span className="text-2xl">{stat.icon}</span>
                </div>

                <h3 className="mt-5 break-words text-3xl font-extrabold tracking-tight">
                  {stat.value}
                </h3>

                <p className="mt-2 text-xs text-slate-500">
                  {stat.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-xl font-bold">Quick Actions</h2>
          <p className="mt-1 text-sm text-slate-400">
            Access your main administration tools.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {quickLinks.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-2xl border border-white/10 bg-slate-900/70 p-6 transition hover:-translate-y-1 hover:border-purple-500/40"
              >
                <span className="text-3xl">{item.icon}</span>
                <h3 className="mt-5 font-bold transition group-hover:text-purple-300">
                  {item.title} →
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {item.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-white/10 bg-slate-900/70 p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row">
            <div>
              <h2 className="text-xl font-bold">
                Event Check-in Overview
              </h2>
              <p className="mt-2 text-sm text-slate-400">
                Track attendee arrivals using QR ticket scans.
              </p>
            </div>

            <Link
              href="/admin/check-in"
              className="h-fit rounded-xl bg-purple-600 px-5 py-3 text-center text-sm font-bold transition hover:bg-purple-500"
            >
              Start Check-in →
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <div>
              <p className="text-sm text-slate-400">Tickets Checked In</p>
              <p className="mt-2 text-3xl font-extrabold">{usedTickets}</p>
            </div>

            <div>
              <p className="text-sm text-slate-400">Pending Reservations</p>
              <p className="mt-2 text-3xl font-extrabold">{pendingBookings}</p>
            </div>

            <div>
              <p className="text-sm text-slate-400">Check-in Progress</p>
              <p className="mt-2 text-3xl font-extrabold">{checkInRate}%</p>
            </div>
          </div>

          <div className="mt-6 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-600 to-fuchsia-400 transition-all"
              style={{ width: `${checkInRate}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {usedTickets} of {totalTickets} sold tickets checked in
          </p>
        </section>

        <section className="mt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Recent Bookings</h2>
              <p className="mt-1 text-sm text-slate-400">
                The latest 10 reservations on your platform.
              </p>
            </div>

            <Link
              href="/admin/attendees"
              className="text-sm font-semibold text-purple-400 hover:text-purple-300"
            >
              View Attendees →
            </Link>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70">
            {recentBookings.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-3xl">🎟️</p>
                <p className="mt-3 font-semibold">No bookings yet</p>
                <p className="mt-2 text-sm text-slate-400">
                  New reservations will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-5 py-4">Attendee</th>
                      <th className="px-5 py-4">Event</th>
                      <th className="px-5 py-4">Tickets</th>
                      <th className="px-5 py-4">Booking</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Amount</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recentBookings.map((booking) => (
                      <tr
                        key={booking.id}
                        className="border-b border-white/5 transition hover:bg-white/[0.03]"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-white">
                            {booking.user.name || "Unnamed"}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {booking.user.email}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {booking.event.title}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {booking.quantity}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle(booking.status)}`}
                          >
                            {booking.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle(booking.payment?.status || "")}`}
                          >
                            {booking.payment?.status || "Not created"}
                          </span>
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-200">
                          {booking.payment
                            ? `₹${(booking.payment.amountPaise / 100).toLocaleString("en-IN", {
                                minimumFractionDigits: 2,
                              })}`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <footer className="mt-14 border-t border-white/10 py-7 text-center text-xs text-slate-500">
          BookMyTickets Admin Panel · Manage events. Track bookings. Make memories.
        </footer>
      </div>
    </main>
  );
}
