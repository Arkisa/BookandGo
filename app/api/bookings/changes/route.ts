import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

// Never cache this, it must be fresh on every poll
export const dynamic = "force-dynamic";

// GET /api/bookings/changes -> { stamp: "3:2026-12-01T10:15:00.000Z" }
// The stamp changes whenever one of THIS user's bookings is created, edited or deleted.
export async function GET() {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  let where: Prisma.BookingWhereInput;
  if (session.user.role === "CUSTOMER") {
    where = { customerId: session.user.id };
  } else if (session.user.role === "PROVIDER") {
    where = { service: { providerId: session.user.id } };
  } else {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const result = await prisma.booking.aggregate({
    where,
    _count: true,
    _max: { updatedAt: true },
  });

  const stamp = `${result._count}:${result._max.updatedAt?.toISOString() ?? "none"}`;
  return NextResponse.json({ stamp }, { headers: { "Cache-Control": "no-store" } });
}