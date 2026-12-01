import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";

  const providers = await prisma.user.findMany({
    where: {
      role: "PROVIDER",
      status: "ACTIVE",
      isListed: true,
      services: { some: { isVisible: true } },
      businessHours: { some: { isClosed: false } },
      ...(q && {
        OR: [
          { businessName: { contains: q, mode: "insensitive" } },
          { name: { contains: q, mode: "insensitive" } },
          {
            services: {
              some: { isVisible: true, name: { contains: q, mode: "insensitive" } },
            },
          },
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