import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAvailableHours } from "@/lib/availability";

// GET /api/bookings -> customer sees their own bookings, provider sees incoming ones
export async function GET() {
  const session = await getServerSession(authOptions);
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
      include: { service: true, customer: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(bookings);
  }

  return NextResponse.json({ error: "Not authorized" }, { status: 403 });
}

const createBookingSchema = z.object({
  serviceId: z.string(),
  date: z.string(), // "YYYY-MM-DD"
  time: z.string(), // "HH:MM"
  notes: z.string().trim().optional(),
});

// POST /api/bookings -> customer requests a booking at a specific date + time
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "CUSTOMER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { serviceId, date, time, notes } = parsed.data;

  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || !service.isVisible) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const availableHours = await getAvailableHours(service.providerId, date);
  if (!availableHours.includes(time)) {
    return NextResponse.json(
      { error: "That time isn't available. Please pick another." },
      { status: 409 }
    );
  }

  const booking = await prisma.booking.create({
    data: {
      customerId: session.user.id,
      serviceId,
      date: new Date(`${date}T00:00:00.000Z`),
      time: new Date(`1970-01-01T${time}:00Z`),
      notes,
    },
  });

  return NextResponse.json(booking, { status: 201 });
}