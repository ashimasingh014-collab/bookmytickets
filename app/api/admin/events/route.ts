
import { NextResponse, connection } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  await connection();

  try {
    // 1. Authenticate the user
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { error: "Please log in." },
        { status: 401 }
      );
    }

    // 2. Check admin permissions
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Admin access required." },
        { status: 403 }
      );
    }

    // 3. Read submitted event details
    const body = await request.json();

    const {
      title,
      description,
      venue,
      startsAt,
      pricePaise,
      capacity,
    } = body;

    // 4. Validate title
    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.trim().length > 150
    ) {
      return NextResponse.json(
        { error: "Please enter a valid event title (maximum 150 characters)." },
        { status: 400 }
      );
    }

    // 5. Validate description and venue
    if (
      (description != null && typeof description !== "string") ||
      (venue != null && typeof venue !== "string") ||
      (typeof description === "string" && description.length > 5000) ||
      (typeof venue === "string" && venue.length > 200)
    ) {
      return NextResponse.json(
        { error: "Invalid description or venue." },
        { status: 400 }
      );
    }

    // 6. Validate ticket price
    if (
      !Number.isSafeInteger(pricePaise) ||
      pricePaise < 0 ||
      pricePaise > 100000000
    ) {
      return NextResponse.json(
        { error: "Please enter a valid ticket price." },
        { status: 400 }
      );
    }

    // 7. Validate capacity
    if (
      !Number.isSafeInteger(capacity) ||
      capacity < 1 ||
      capacity > 1000000
    ) {
      return NextResponse.json(
        { error: "Capacity must be between 1 and 1,000,000." },
        { status: 400 }
      );
    }

    // 8. Validate event date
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
          { error: "Please enter a valid event date." },
          { status: 400 }
        );
      }
    }

    // 9. Save event in Neon PostgreSQL
    const event = await prisma.event.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        venue: venue?.trim() || null,
        startsAt: eventDate,
        pricePaise,
        capacity,
        isActive: true,
      },
    });

    // 10. Return success
    return NextResponse.json(
      {
        message: "Event created successfully!",
        event: {
          id: event.id,
          title: event.title,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create event error:", error);

    return NextResponse.json(
      { error: "Could not create event. Please try again." },
      { status: 500 }
    );
  }
}
