import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { sendBookingEmails } from "@/lib/bookingEmails";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { MAX_PENDING_PER_CUSTOMER, PENDING_TTL_HOURS } from "@/lib/constants";
import {
  getAvailableHours,
  getNowInAppTz,
  isValidDateStr,
  isValidTimeStr,
} from "@/lib/availability";

// GET /api/bookings -> customer sees their own bookings, provider sees incoming ones
export async function GET() {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  if (session.user.role === "CUSTOMER") {
    const bookings = await prisma.booking.findMany({
      where: { customerId: session.user.id },
      include: { service: { include: { provider: { select: { name: true, businessName: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(bookings);
  }

  if (session.user.role === "PROVIDER") {
    const bookings = await prisma.booking.findMany({
      where: { service: { providerId: session.user.id } },
      include: { service: true, customer: { select: { name: true, email: true, profileImage: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(bookings);
  }

  return NextResponse.json({ error: "Not authorized" }, { status: 403 });
}

const createBookingSchema = z.object({
  serviceId: z.string().min(1, "serviceId is required"),
  date: z.string(), // "YYYY-MM-DD"
  time: z.string(), // "HH:MM"
  notes: z.string().trim().max(500, "Notes are too long").optional(),
});

// POST /api/bookings -> customer requests a booking at a specific date + time
export async function POST(req: Request) {
  // 1. Who is asking?
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }
  if (session.user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Only customers can book" }, { status: 403 });
  }

  // getActiveSession only blocks DEACTIVATED, so check for ACTIVE ourselves
  const customer = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { status: true },
  });
  if (!customer || customer.status !== "ACTIVE") {
    return NextResponse.json({ error: "Your account must be active to book" }, { status: 403 });
  }

  // 2. Validate the input (bad input = 400, never a crash)
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { serviceId, date, time } = parsed.data;
  const notes = parsed.data.notes || undefined;

  if (!isValidDateStr(date)) {
    return NextResponse.json(
      { error: "date must be a real date in YYYY-MM-DD format" },
      { status: 400 }
    );
  }
  if (!isValidTimeStr(time)) {
    return NextResponse.json({ error: "time must be in HH:MM format" }, { status: 400 });
  }
  if (date < getNowInAppTz().dateStr) {
    return NextResponse.json({ error: "You can't book a date in the past" }, { status: 400 });
  }

    const livePending = await prisma.booking.count({
    where: {
      customerId: session.user.id,
      status: "PENDING",
      createdAt: { gt: new Date(Date.now() - PENDING_TTL_HOURS * 60 * 60 * 1000) },
    },
  });
  if (livePending >= MAX_PENDING_PER_CUSTOMER) {
    return NextResponse.json(
      {
        error: `You already have ${MAX_PENDING_PER_CUSTOMER} requests waiting for a reply. Wait for a response or cancel one first.`,
      },
      { status: 429 }
    );
  }

  // 3. The service must be visible, and its provider listed + ACTIVE
  const service = await prisma.service.findUnique({
    where: { id: serviceId },
    include: { provider: { select: { status: true, isListed: true } } },
  });
  if (
    !service ||
    !service.isVisible ||
    service.provider.status !== "ACTIVE" ||
    !service.provider.isListed
  ) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  // 4. Re-check availability and create the booking in ONE transaction.
  //    Serializable means that if two customers try the same slot at the
  //    same moment, the database makes one of them fail instead of
  //    letting both succeed.
  try {
    const booking = await prisma.$transaction(
      async (tx) => {
        const available = await getAvailableHours(serviceId, date, tx);
        if (!available.includes(time)) return null;

          return tx.booking.create({
          data: {
            customerId: session.user.id,
            serviceId,
            date: new Date(`${date}T00:00:00.000Z`),
            time: new Date(`1970-01-01T${time}:00.000Z`),
            notes,
            priceAtBooking: service.price,
            durationHoursAtBooking: service.durationHours,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    if (!booking) {
      return NextResponse.json(
        { error: "That time isn't available. Please pick another." },
        { status: 409 }
      );
    }

    void sendBookingEmails(booking.id, "REQUESTED");
    return NextResponse.json(booking, { status: 201 });

  } catch (err) {
    // P2034 = the database detected a clash with another booking at the same moment
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2034") {
      return NextResponse.json(
        { error: "Someone just took that slot. Please pick another." },
        { status: 409 }
      );
    }
    console.error("Create booking failed:", err);
    return NextResponse.json({ error: "Could not create the booking" }, { status: 500 });
  }
}
