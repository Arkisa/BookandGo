import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { getNowInAppTz } from "@/lib/availability";


const HOUR_TIME_PATTERN = /^(?:[01]\d|2[0-3]):00$/;
const END_TIME_PATTERN = /^(?:[01]\d|2[0-4]):00$/; // 24:00 = end of day
const toTimeDate = (t: string) => new Date(`1970-01-01T${t === "24:00" ? "00:00" : t}:00Z`);

function isValidDateKey(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month &&
    date.getUTCDate() === day
  );
}

export async function GET() {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  if (session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const today = getNowInAppTz().dateStr;
  const blocked = await prisma.blockedTime.findMany({
    where: {
      providerId: session.user.id,
      date: { gte: new Date(`${today}T00:00:00.000Z`) },
    },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  return NextResponse.json(blocked);
}

const createBlockedSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format."),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
}).superRefine((blocked, ctx) => {
    if (blocked.endTime !== undefined && !END_TIME_PATTERN.test(blocked.endTime)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["endTime"],
      message: "End time must be on the hour (01:00 to 24:00).",
    });
  }
  if (blocked.endTime !== undefined && !HOUR_TIME_PATTERN.test(blocked.endTime)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["endTime"],
      message: "End time must be on the hour (00:00 to 23:00).",
    });
  }
  if (blocked.startTime !== undefined && blocked.endTime === undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["endTime"],
      message: "An end time is required when a start time is provided.",
    });
  }
  if (blocked.startTime === undefined && blocked.endTime !== undefined) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["startTime"],
      message: "A start time is required when an end time is provided.",
    });
  }
  if (
    blocked.startTime !== undefined &&
    blocked.endTime !== undefined &&
    blocked.startTime >= blocked.endTime
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["endTime"],
      message: "End time must be later than start time.",
    });
  }
});

export async function POST(req: Request) {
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
  const parsed = createBlockedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { date, startTime, endTime } = parsed.data;
  if (!isValidDateKey(date)) {
    return NextResponse.json({ error: "Date must be a valid calendar date." }, { status: 400 });
  }
  if (date < getNowInAppTz().dateStr) {
    return NextResponse.json({ error: "Date cannot be in the past." }, { status: 400 });
  }

  const blockStart = startTime ? Number(startTime.slice(0, 2)) * 60 : 0;
  const blockEnd = endTime ? Number(endTime.slice(0, 2)) * 60 : 24 * 60;
  const liveBookings = await prisma.booking.findMany({
    where: {
      date: new Date(`${date}T00:00:00.000Z`),
      status: { in: ["PENDING", "CONFIRMED"] },
      service: { providerId: session.user.id },
    },
    select: {
      time: true,
      durationHoursAtBooking: true,
      service: { select: { durationHours: true } },
    },
  });
  const clashes = liveBookings.filter((b) => {
    const s = b.time.getUTCHours() * 60 + b.time.getUTCMinutes();
    const e = s + (b.durationHoursAtBooking ?? b.service.durationHours) * 60;
    return s < blockEnd && blockStart < e;
  });
  if (clashes.length > 0) {
    return NextResponse.json(
      {
        error: `${clashes.length} pending or confirmed booking(s) overlap this block. Cancel or decline them first.`,
      },
      { status: 409 }
    );
  }

  const blocked = await prisma.blockedTime.create({
    data: {
      providerId: session.user.id,
      date: new Date(`${date}T00:00:00.000Z`),
      startTime: startTime ? toTimeDate(startTime) : null,
      endTime: endTime ? toTimeDate(endTime) : null,
    },
  });

  return NextResponse.json(blocked, { status: 201 });
}
