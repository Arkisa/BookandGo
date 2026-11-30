import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

const DAYS = [0, 1, 2, 3, 4, 5, 6];
const HOUR_TIME_PATTERN = /^(?:[01]\d|2[0-3]):00$/;

export async function GET() {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  if (session.user.role !== "PROVIDER") {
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
  dayOfWeek: z.number().int().min(0).max(6),
  isClosed: z.boolean(),
  openTime: z.string().regex(HOUR_TIME_PATTERN, "Open time must be on the hour (00:00 to 23:00)."),
  closeTime: z.string().regex(HOUR_TIME_PATTERN, "Close time must be on the hour (00:00 to 23:00)."),
}).superRefine((day, ctx) => {
  if (!day.isClosed && day.closeTime <= day.openTime) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["closeTime"],
      message: "Close time must be later than open time.",
    });
  }
});

const hoursSchema = z.array(dayHoursSchema).length(7).superRefine((days, ctx) => {
  if (new Set(days.map((day) => day.dayOfWeek)).size !== DAYS.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Provide each weekday exactly once.",
    });
  }
});

export async function PUT(req: Request) {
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