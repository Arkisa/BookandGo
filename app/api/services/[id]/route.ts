import { getNowInAppTz } from "@/lib/availability";
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

const priceSchema = z
  .number({ invalid_type_error: "Price must be a number" })
  .finite("Price must be a valid number")
  .min(0, "Price must be 0 or more")
  .max(99_999_999.99, "Price cannot exceed 99,999,999.99")
  .refine((value) => Number(value.toFixed(2)) === value, {
    message: "Price must have at most 2 decimal places",
  });

const durationHoursSchema = z
  .number({ invalid_type_error: "Duration must be a whole number from 1 to 12" })
  .int("Duration must be a whole number from 1 to 12")
  .min(1, "Duration must be from 1 to 12 hours")
  .max(12, "Duration must be from 1 to 12 hours");

const updateSchema = z.object({
  name: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
  price: priceSchema,
  durationHours: durationHoursSchema,
});

async function assertOwnership(serviceId: string, providerId: string) {
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  if (!service || service.providerId !== providerId) return null;
  return service;
}

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  if (session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const owned = await assertOwnership(params.id, session.user.id);
  if (!owned) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }
    // Changing the duration would change how long existing bookings block time
  if (parsed.data.durationHours !== owned.durationHours) {
    const today = getNowInAppTz().dateStr;
    const upcoming = await prisma.booking.count({
      where: {
        serviceId: params.id,
        status: { in: ["PENDING", "CONFIRMED"] },
        date: { gte: new Date(`${today}T00:00:00.000Z`) },
      },
    });
    if (upcoming > 0) {
      return NextResponse.json(
        {
          error:
            "You can't change the duration while this service has upcoming bookings. Cancel or complete them first, or add a new service.",
        },
        { status: 409 }
      );
    }
  }
  const updated = await prisma.service.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description || null }
        : {}),
    },
  });

  return NextResponse.json({ ...updated, price: updated.price.toFixed(2) });
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  if (session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const owned = await assertOwnership(params.id, session.user.id);
  if (!owned) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const bookingCount = await prisma.booking.count({ where: { serviceId: params.id } });
  if (bookingCount > 0) {
    return NextResponse.json(
      { error: "This service has bookings. Hide it instead." },
      { status: 409 }
    );
  }

  try {
    await prisma.service.delete({ where: { id: params.id } });
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      (err.code === "P2003" || err.code === "P2014")
    ) {
      return NextResponse.json(
        { error: "This service has bookings. Hide it instead." },
        { status: 409 }
      );
    }
    throw err;
  }

  return NextResponse.json({ success: true });
}

// GET /api/services/[id] -> one public, bookable service
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const service = await prisma.service.findFirst({
    where: {
      id: params.id,
      isVisible: true,
      provider: { isListed: true, status: "ACTIVE" },
    },
    include: { provider: { select: { name: true, businessName: true } } },
  });
  if (!service) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }
  return NextResponse.json({ ...service, price: service.price.toFixed(2) });
}