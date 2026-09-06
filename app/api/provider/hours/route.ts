import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DAYS = [0, 1, 2, 3, 4, 5, 6];

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const existing = await prisma.businessHours.findMany({
    where: { providerId: session.user.id },
  });
  const byDay = new Map(existing.map((h) => [h.dayOfWeek, h]));

  const result = DAYS.map((dayOfWeek) => {
    const h = byDay.get(dayOfWeek);
    return {
      dayOfWeek,
      isClosed: h?.isClosed ?? true,
      openTime: h?.openTime ? h.openTime.toISOString().slice(11, 16) : "09:00",
      closeTime: h?.closeTime ? h.closeTime.toISOString().slice(11, 16) : "17:00",
    };
  });

  return NextResponse.json(result);
}

const dayHoursSchema = z.object({
  dayOfWeek: z.number().min(0).max(6),
  isClosed: z.boolean(),
  openTime: z.string(),
  closeTime: z.string(),
});
const hoursSchema = z.array(dayHoursSchema).length(7);

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = hoursSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  await Promise.all(
    parsed.data.map((day) =>
      prisma.businessHours.upsert({
        where: { providerId_dayOfWeek: { providerId: session.user.id, dayOfWeek: day.dayOfWeek } },
        update: {
          isClosed: day.isClosed,
          openTime: new Date(`1970-01-01T${day.openTime}:00Z`),
          closeTime: new Date(`1970-01-01T${day.closeTime}:00Z`),
        },
        create: {
          providerId: session.user.id,
          dayOfWeek: day.dayOfWeek,
          isClosed: day.isClosed,
          openTime: new Date(`1970-01-01T${day.openTime}:00Z`),
          closeTime: new Date(`1970-01-01T${day.closeTime}:00Z`),
        },
      })
    )
  );

  return NextResponse.json({ ok: true });
}