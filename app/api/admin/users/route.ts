import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getActiveSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { role: { not: "ADMIN" } },
    select: {
      id: true,
      name: true,
      firstName: true,
      lastName: true,
      email: true,
      age: true,
      role: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(users);
}
