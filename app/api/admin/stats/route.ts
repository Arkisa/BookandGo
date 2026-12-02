import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getActiveSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const [activeUsers, inactiveUsers, visibleServices, hiddenServices] = await Promise.all([
    prisma.user.count({ where: { status: "ACTIVE", role: { not: "ADMIN" } } }),
    prisma.user.count({ where: { status: "DEACTIVATED", role: { not: "ADMIN" } } }),
    prisma.user.count({ where: { role: "PROVIDER", isListed: true } }),
    prisma.user.count({ where: { role: "PROVIDER", isListed: false } }),
  ]);

  return NextResponse.json({ activeUsers, inactiveUsers, visibleServices, hiddenServices });
}
