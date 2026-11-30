import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/providers/[id] -> a single business profile with its visible services
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const provider = await prisma.user.findFirst({
    where: { id: params.id, role: "PROVIDER", status: "ACTIVE", isListed: true },
    select: {
      id: true,
      name: true,
      businessName: true,
      bio: true,
      profileImage: true,
      services: {
        where: { isVisible: true },
        select: { id: true, name: true, description: true, price: true, durationHours: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!provider) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  return NextResponse.json(provider);
}