import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ---------- Helpers shared with the booking API (Task 5) ----------

export function isValidDateStr(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  // Rejects things like 2026-02-31, which JS would silently roll over
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === dateStr;
}

export function isValidTimeStr(timeStr: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr);
}

function timeToMinutes(d: Date) {
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

function minutesToLabel(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

// "Today" and "now" in the app timezone (APP_TIMEZONE), NOT in UTC.
export function getNowInAppTz(): { dateStr: string; minutes: number } {
  const tz = process.env.APP_TIMEZONE || "Asia/Manila";
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    // Bad APP_TIMEZONE value: fall back so the app does not crash
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  }
  const parts: Record<string, string> = {};
  for (const p of formatter.formatToParts(new Date())) parts[p.type] = p.value;
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// ---------- Core availability logic ----------

// Returns the bookable start times ("HH:MM") for ONE service on a date.
// A start time is bookable only if:
//  - the service is visible and its provider is listed + ACTIVE
//  - the whole stay (start .. start + durationHours) is inside business hours
//  - it does not overlap a blocked time
//  - it does not overlap a PENDING/CONFIRMED booking of the SAME service
//  - it is in the future (app timezone)
// Pass `db` (a transaction client) to run the check inside prisma.$transaction.
export async function getAvailableHours(
  serviceId: string,
  dateStr: string,
  db: Prisma.TransactionClient = prisma
): Promise<string[]> {
  if (!isValidDateStr(dateStr)) return [];

  // Past dates -> nothing
  const now = getNowInAppTz();
  if (dateStr < now.dateStr) return [];

  const service = await db.service.findUnique({
    where: { id: serviceId },
    include: { provider: { select: { id: true, status: true, isListed: true } } },
  });
  if (
    !service ||
    !service.isVisible ||
    service.provider.status !== "ACTIVE" ||
    !service.provider.isListed
  ) {
    return [];
  }

  const providerId = service.providerId;
  const durationMins = Math.max(1, service.durationHours) * 60;
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  const dayOfWeek = date.getUTCDay();

  // Business hours for that weekday
  const hours = await db.businessHours.findUnique({
    where: { providerId_dayOfWeek: { providerId, dayOfWeek } },
  });
  if (!hours || hours.isClosed || !hours.openTime || !hours.closeTime) return [];

  const openMinutes = timeToMinutes(hours.openTime);
  const closeMinutes = timeToMinutes(hours.closeTime);

  // Blocked times that day
  const blocked = await db.blockedTime.findMany({ where: { providerId, date } });
  const blockedRanges: Array<[number, number]> = [];
  for (const b of blocked) {
    if (!b.startTime || !b.endTime) return []; // whole day blocked
    blockedRanges.push([timeToMinutes(b.startTime), timeToMinutes(b.endTime)]);
  }

  // Existing bookings of THIS service only (PC 1 and PC 2 are separate services)
  const existing = await db.booking.findMany({
    where: { serviceId, date, status: { in: ["PENDING", "CONFIRMED"] } },
    select: { time: true },
  });
  const takenRanges: Array<[number, number]> = existing.map((b) => {
    const start = timeToMinutes(b.time);
    return [start, start + durationMins];
  });

  const overlaps = (aStart: number, aEnd: number, [bStart, bEnd]: [number, number]) =>
    aStart < bEnd && bStart < aEnd;

  const available: string[] = [];
  // Last start must leave room to finish by closing time
  for (let start = openMinutes; start + durationMins <= closeMinutes; start += 60) {
    const end = start + durationMins;

    if (dateStr === now.dateStr && start <= now.minutes) continue; // already past
    if (blockedRanges.some((r) => overlaps(start, end, r))) continue;
    if (takenRanges.some((r) => overlaps(start, end, r))) continue;

    available.push(minutesToLabel(start));
  }

  return available;
}
