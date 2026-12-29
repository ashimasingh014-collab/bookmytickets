
"use client";

import { useMemo, useState } from "react";

type Attendee = {
  id: string;
  name: string | null;
  email: string;
  reservations: {
    id: string;
    payment: {
      status: string;
      amountPaise: number;
    } | null;
    tickets: {
      ticketNumber: number;
      status: string;
      checkedInAt: Date | null;
    }[];
  }[];
};

export default function AttendeeSearch({
  attendees,
}: {
  attendees: Attendee[];
}) {
  const [search, setSearch] = useState("");

  const filteredAttendees = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return attendees;

    return attendees.filter(
      (attendee) =>
        attendee.name?.toLowerCase().includes(query) ||
        attendee.email.toLowerCase().includes(query)
    );
  }, [attendees, search]);

  return (
    <div>
      <div className="border-b border-slate-800 p-5">
        <h2 className="text-xl font-semibold">
          Registered Attendees
        </h2>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email..."
          className="mt-4 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-purple-500"
        />

        <p className="mt-2 text-xs text-slate-400">
          Showing {filteredAttendees.length} of {attendees.length} attendees
        </p>
      </div>

      {filteredAttendees.length === 0 ? (
        <p className="p-8 text-center text-slate-400">
          No matching attendees found.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800 text-slate-300">
              <tr>
                <th className="p-4">Attendee</th>
                <th className="p-4">Bookings</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Tickets</th>
                <th className="p-4">Check-in</th>
              </tr>
            </thead>

            <tbody>
              {filteredAttendees.map((attendee) => {
                const tickets = attendee.reservations.flatMap(
                  (reservation) => reservation.tickets
                );

                const successfulPayments =
                  attendee.reservations.filter(
                    (reservation) =>
                      reservation.payment?.status === "SUCCESS"
                  ).length;

                const checkedIn = tickets.filter(
                  (ticket) => ticket.status === "USED"
                ).length;

                return (
                  <tr
                    key={attendee.id}
                    className="border-t border-slate-800 align-top hover:bg-slate-800/50"
                  >
                    <td className="p-4">
                      <a
  href={`/admin/attendees/${attendee.id}`}
  className="font-semibold text-purple-400 hover:text-purple-300 hover:underline"
>
  {attendee.name || "Unnamed"}
</a>
                      <p className="mt-1 text-slate-400">
                        {attendee.email}
                      </p>
                    </td>

                    <td className="p-4">
                      {attendee.reservations.length}
                    </td>

                    <td className="p-4">
                      {successfulPayments} successful
                    </td>

                    <td className="p-4">
                      {tickets.length}
                      <div className="mt-2 space-y-1">
                        {tickets.map((ticket) => (
                          <p
                            key={ticket.ticketNumber}
                            className="text-xs text-slate-400"
                          >
                            #{ticket.ticketNumber}: {ticket.status}
                          </p>
                        ))}
                      </div>
                    </td>

                    <td className="p-4">
                      {checkedIn} / {tickets.length}
                      <p className="mt-1 text-xs text-slate-400">
                        Checked in
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
