
import { NextResponse, connection } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();

  try {
    // 1. Authentication
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    // 2. Admin authorization
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    const { id } = await params;

    const existingEvent = await prisma.event.findUnique({
      where: { id },
    });

    if (!existingEvent) {
      return NextResponse.json(
        { error: "Event not found." },
        { status: 404 }
      );
    }

    const body = await request.json();

    // 3. Handle activation/deactivation separately
    if (Object.keys(body).length === 1 && typeof body.isActive === "boolean") {
      const event = await prisma.event.update({
        where: { id },
        data: { isActive: body.isActive },
      });

      return NextResponse.json({
        message: event.isActive
          ? "Event activated successfully!"
          : "Event deactivated successfully!",
        event: {
          id: event.id,
          title: event.title,
          isActive: event.isActive,
        },
      });
    }

    // 4. Existing event editing functionality
    const {
      title,
      description,
      venue,
      startsAt,
      pricePaise,
      capacity,
    } = body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return NextResponse.json(
        { error: "Enter a valid event title." },
        { status: 400 }
      );
    }

    if (
      (description !== null && typeof description !== "string") ||
      (venue !== null && typeof venue !== "string") ||
      (typeof description === "string" && description.length > 5000) ||
      (typeof venue === "string" && venue.length > 200)
    ) {
      return NextResponse.json(
        { error: "Invalid description or venue." },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(pricePaise) ||
      pricePaise < 0 ||
      pricePaise > 100000000
    ) {
      return NextResponse.json(
        { error: "Invalid ticket price." },
        { status: 400 }
      );
    }

    if (
      !Number.isSafeInteger(capacity) ||
      capacity < 1 ||
      capacity > 1000000
    ) {
      return NextResponse.json(
        { error: "Invalid ticket capacity." },
        { status: 400 }
      );
    }

    let eventDate: Date | null = null;

    if (startsAt !== null && startsAt !== undefined && startsAt !== "") {
      if (typeof startsAt !== "string") {
        return NextResponse.json(
          { error: "Invalid event date." },
          { status: 400 }
        );
      }

      eventDate = new Date(startsAt);

      if (Number.isNaN(eventDate.getTime())) {
        return NextResponse.json(
          { error: "Invalid event date." },
          { status: 400 }
        );
      }
    }

    const updatedEvent = await prisma.$transaction(async (tx) => {
      const currentEvent = await tx.event.findUnique({
        where: { id },
      });

      if (!currentEvent) {
        throw new Error("EVENT_NOT_FOUND");
      }

      const allocatedTickets =
        currentEvent.bookedCount + currentEvent.reservedCount;

      if (capacity < allocatedTickets) {
        throw new Error("CAPACITY_TOO_LOW");
      }

      return tx.event.update({
        where: { id },
        data: {
          title: title.trim(),
          description: description?.trim() || null,
          venue: venue?.trim() || null,
          startsAt: eventDate,
          pricePaise,
          capacity,
        },
      });
    });

    return NextResponse.json({
      message: "Event updated successfully!",
      event: {
        id: updatedEvent.id,
        title: updatedEvent.title,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "EVENT_NOT_FOUND") {
        return NextResponse.json(
          { error: "Event not found." },
          { status: 404 }
        );
      }

      if (error.message === "CAPACITY_TOO_LOW") {
        return NextResponse.json(
          {
            error:
              "Capacity cannot be lower than the number of booked and reserved tickets.",
          },
          { status: 400 }
        );
      }
    }

    console.error("Update event error:", error);

    return NextResponse.json(
      { error: "Could not update event." },
      { status: 500 }
    );
  }
}
