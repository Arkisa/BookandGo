import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/services?q=haircut        -> public search, only visible services
// GET /api/services?mine=true        -> the logged-in provider's own services,
//                                        including hidden ones
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const mine = searchParams.get("mine") === "true";

  if (mine) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "PROVIDER") {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
    const services = await prisma.service.findMany({
      where: { providerId: session.user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(services);
  }

  const services = await prisma.service.findMany({
    where: {
      isVisible: true,
      ...(q && { name: { contains: q, mode: "insensitive" } }),
    },
    include: { provider: { select: { name: true, businessName: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(services);
}

const createServiceSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().trim().optional(),
  price: z.number().nonnegative("Price can't be negative"),
});

// POST /api/services -> provider creates a new service (replaces manage_prices insert)
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const body = await req.json();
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
      description: parsed.data.description,
      price: parsed.data.price,
    },
  });

  return NextResponse.json(service, { status: 201 });
}
