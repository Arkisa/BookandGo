import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getNowInAppTz } from "@/lib/appTime";
import { MIN_LEAD_MINUTES, PENDING_TTL_HOURS } from "@/lib/constants";
import { getHoliday } from "@/lib/holidays";

export { getNowInAppTz } from "@/lib/appTime";

// ---------- Helpers shared with the booking API ----------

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

// A stored END time of 00:00 means "24:00" (end of day)
function endToMinutes(d: Date) {
  const m = timeToMinutes(d);
  return m === 0 ? 24 * 60 : m;
}

function minutesToLabel(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
}

// ---------- Core availability logic ----------

export async function getAvailableHours(
  serviceId: string,
  dateStr: string,
  db: Prisma.TransactionClient = prisma
): Promise<string[]> {
  if (!isValidDateStr(dateStr)) return [];

  const now = getNowInAppTz();
  if (dateStr < now.dateStr) return [];
  const holiday = await getHoliday(dateStr);
  if (holiday) return [];

  const service = await db.service.findUnique({
    where: { id: serviceId },
    include: {
      provider: {
        select: { id: true, status: true, isListed: true, singleBookingAtATime: true },
      },
    },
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

  const hours = await db.businessHours.findUnique({
    where: { providerId_dayOfWeek: { providerId, dayOfWeek } },
  });
  if (!hours || hours.isClosed || !hours.openTime || !hours.closeTime) return [];

  const openMinutes = timeToMinutes(hours.openTime);
  const closeMinutes = endToMinutes(hours.closeTime);
  if (closeMinutes <= openMinutes) return [];

  const blocked = await db.blockedTime.findMany({ where: { providerId, date } });
  const blockedRanges: Array<[number, number]> = [];
  for (const b of blocked) {
    if (!b.startTime || !b.endTime) return []; // whole day blocked
    blockedRanges.push([timeToMinutes(b.startTime), endToMinutes(b.endTime)]);
  }

  // PENDING requests only block their slot until they expire.
  // In "single booking at a time" mode, bookings of ANY of this provider's services block.
  const pendingCutoff = new Date(Date.now() - PENDING_TTL_HOURS * 60 * 60 * 1000);
  const existing = await db.booking.findMany({
    where: {
      date,
      ...(service.provider.singleBookingAtATime
        ? { service: { providerId } }
        : { serviceId }),
      OR: [
        { status: "CONFIRMED" },
        { status: "PENDING", createdAt: { gt: pendingCutoff } },
      ],
    },
    select: {
      time: true,
      durationHoursAtBooking: true,
      service: { select: { durationHours: true } },
    },
  });
  const takenRanges: Array<[number, number]> = existing.map((b) => {
    const start = timeToMinutes(b.time);
    const dur = Math.max(1, b.durationHoursAtBooking ?? b.service.durationHours) * 60;
    return [start, start + dur];
  });

  const overlaps = (aStart: number, aEnd: number, [bStart, bEnd]: [number, number]) =>
    aStart < bEnd && bStart < aEnd;

  const available: string[] = [];
  for (let start = openMinutes; start + durationMins <= closeMinutes; start += 60) {
    const end = start + durationMins;

    if (dateStr === now.dateStr && start < now.minutes + MIN_LEAD_MINUTES) continue;
    if (blockedRanges.some((r) => overlaps(start, end, r))) continue;
    if (takenRanges.some((r) => overlaps(start, end, r))) continue;

    available.push(minutesToLabel(start));
  }

  return available;
}