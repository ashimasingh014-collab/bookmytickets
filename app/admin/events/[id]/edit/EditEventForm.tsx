
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type EventData = {
  id: string;
  title: string;
  description: string;
  venue: string;
  startsAt: string;
  pricePaise: number;
  capacity: number;
};

export default function EditEventForm({
  event,
}: {
  event: EventData;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description);
  const [venue, setVenue] = useState(event.venue);
  const [startsAt, setStartsAt] = useState(
    event.startsAt ? event.startsAt.slice(0, 16) : ""
  );
  const [price, setPrice] = useState(
    (event.pricePaise / 100).toFixed(2)
  );
  const [capacity, setCapacity] = useState(String(event.capacity));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!title.trim() || Number(price) < 0 || Number(capacity) < 1) {
      setError("Please enter valid event details.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/admin/events/${event.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title,
          description,
          venue,
          startsAt: startsAt || null,
          pricePaise: Math.round(Number(price) * 100),
          capacity: Number(capacity),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Could not update event.");
        setLoading(false);
        return;
      }

      router.push("/admin/events");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900 p-6"
    >
      <div>
        <label className="mb-2 block text-sm font-medium">
          Event Title *
        </label>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          Description
        </label>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">Venue</label>
        <input
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          Event Date and Time
        </label>
        <input
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">
            Ticket Price (₹) *
          </label>
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Ticket Capacity *
          </label>
          <input
            required
            type="number"
            min="1"
            step="1"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 outline-none focus:border-purple-500"
          />
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-xl bg-purple-600 px-5 py-3 font-semibold hover:bg-purple-500 disabled:opacity-50"
      >
        {loading ? "Saving Changes..." : "Save Changes"}
      </button>
    </form>
  );
}
