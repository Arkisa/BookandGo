import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/providers?q=search -> public list of businesses with at least one visible service
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";

  const providers = await prisma.user.findMany({
    where: {
      role: "PROVIDER",
      services: { some: { isVisible: true } },
      ...(q && {
        OR: [
          { businessName: { contains: q, mode: "insensitive" } },
          { name: { contains: q, mode: "insensitive" } },
        ],
      }),
    },
    select: {
      id: true,
      name: true,
      businessName: true,
      bio: true,
      profileImage: true,
    },
    orderBy: { businessName: "asc" },
  });

  return NextResponse.json(providers);
}