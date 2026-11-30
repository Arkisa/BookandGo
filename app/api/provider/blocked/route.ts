import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

const HOUR_TIME_PATTERN = /^(?:[01]\d|2[0-3]):00$/;

function currentDateKey() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(
    today.getDate()
  ).padStart(2, "0")}`;
}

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

  const today = currentDateKey();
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
  if (blocked.startTime !== undefined && !HOUR_TIME_PATTERN.test(blocked.startTime)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["startTime"],
      message: "Start time must be on the hour (00:00 to 23:00).",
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
  if (date < currentDateKey()) {
    return NextResponse.json({ error: "Date cannot be in the past." }, { status: 400 });
  }

  const blocked = await prisma.blockedTime.create({
    data: {
      providerId: session.user.id,
      date: new Date(`${date}T00:00:00.000Z`),
      startTime: startTime ? new Date(`1970-01-01T${startTime}:00Z`) : null,
      endTime: endTime ? new Date(`1970-01-01T${endTime}:00Z`) : null,
    },
  });

  return NextResponse.json(blocked, { status: 201 });
}