
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import EditEventForm from "./EditEventForm";

export const instant = false;

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();

  const session = await auth();

  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/");

  const { id } = await params;

  const event = await prisma.event.findUnique({
    where: { id },
  });

  if (!event) notFound();

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto max-w-3xl">
        <a
          href="/admin/events"
          className="text-sm text-purple-400 hover:text-purple-300"
        >
          ← Back to Events
        </a>

        <h1 className="mt-6 text-3xl font-bold">Edit Event</h1>

        <p className="mt-2 text-slate-400">
          Update your event information.
        </p>

        <div className="mt-8">
          <EditEventForm
            event={{
              id: event.id,
              title: event.title,
              description: event.description || "",
              venue: event.venue || "",
              startsAt: event.startsAt
                ? event.startsAt.toISOString()
                : "",
              pricePaise: event.pricePaise,
              capacity: event.capacity,
            }}
          />
        </div>
      </div>
    </main>
  );
}
