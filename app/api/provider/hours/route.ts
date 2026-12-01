import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

const DAYS = [0, 1, 2, 3, 4, 5, 6];
const OPEN_PATTERN = /^(?:[01]\d|2[0-3]):00$/;
const CLOSE_PATTERN = /^(?:[01]\d|2[0-4]):00$/; // 24:00 = end of day

// "24:00" is stored as 00:00 and read back as 24:00
const toTimeDate = (t: string) => new Date(`1970-01-01T${t === "24:00" ? "00:00" : t}:00Z`);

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
    const close = h?.closeTime ? h.closeTime.toISOString().slice(11, 16) : "17:00";
    return {
      dayOfWeek,
      isClosed: h?.isClosed ?? true,
      openTime: h?.openTime ? h.openTime.toISOString().slice(11, 16) : "09:00",
      closeTime: close === "00:00" ? "24:00" : close,
    };
  });

  return NextResponse.json(result);
}

const dayHoursSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isClosed: z.boolean(),
    openTime: z.string().regex(OPEN_PATTERN, "Open time must be on the hour (00:00 to 23:00)."),
    closeTime: z.string().regex(CLOSE_PATTERN, "Close time must be on the hour (01:00 to 24:00)."),
  })
  .superRefine((day, ctx) => {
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

  // All-or-nothing
  await prisma.$transaction(
    parsed.data.map((day) => {
      const data = {
        isClosed: day.isClosed,
        openTime: toTimeDate(day.openTime),
        closeTime: toTimeDate(day.closeTime),
      };
      return prisma.businessHours.upsert({
        where: {
          providerId_dayOfWeek: { providerId: session.user.id, dayOfWeek: day.dayOfWeek },
        },
        update: data,
        create: { providerId: session.user.id, dayOfWeek: day.dayOfWeek, ...data },
      });
    })
  );

  return NextResponse.json({ ok: true });
}