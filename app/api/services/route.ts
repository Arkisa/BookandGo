import { NextResponse } from "next/server";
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

// GET /api/services?q=haircut        -> public search, only visible services
// GET /api/services?mine=true        -> the logged-in provider's own services,
//                                        including hidden ones
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const mine = searchParams.get("mine") === "true";

  if (mine) {
    const session = await getActiveSession();
    if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
    if (session.user.role !== "PROVIDER") {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    const services = await prisma.service.findMany({
      where: { providerId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(
      services.map((service) => ({ ...service, price: service.price.toFixed(2) }))
    );
  }

  const services = await prisma.service.findMany({
    where: {
      isVisible: true,
      // Hide services from providers who are unlisted or deactivated
        provider: {
        isListed: true,
        status: "ACTIVE",
        businessHours: { some: { isClosed: false } },
      },
      ...(q && { name: { contains: q, mode: "insensitive" } }),
    },
    include: { provider: { select: { name: true, businessName: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(
    services.map((service) => ({ ...service, price: service.price.toFixed(2) }))
  );
}

const createServiceSchema = z.object({
  name: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().optional(),
  price: priceSchema,
  durationHours: durationHoursSchema,
});

// POST /api/services -> provider creates a new service (replaces manage_prices insert)
export async function POST(req: Request) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  if (session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = createServiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const service = await prisma.service.create({
    data: {
      providerId: session.user.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      price: parsed.data.price,
      durationHours: parsed.data.durationHours,
    },
  });

  return NextResponse.json(
    { ...service, price: service.price.toFixed(2) },
    { status: 201 }
  );
}
