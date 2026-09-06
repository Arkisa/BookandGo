import { prisma } from "@/lib/prisma";

function timeToMinutes(d: Date) {
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

function minutesToLabel(mins: number) {
  const h = Math.floor(mins / 60);
  return `${h.toString().padStart(2, "0")}:00`;
}

// Returns the list of bookable "HH:00" hours for a provider on a given date,
// after applying their weekly business hours and any blocked time.
export async function getAvailableHours(providerId: string, dateStr: string): Promise<string[]> {
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  const dayOfWeek = date.getUTCDay();

  const hours = await prisma.businessHours.findUnique({
    where: { providerId_dayOfWeek: { providerId, dayOfWeek } },
  });

  if (!hours || hours.isClosed || !hours.openTime || !hours.closeTime) {
    return [];
  }

  const openMinutes = timeToMinutes(hours.openTime);
  const closeMinutes = timeToMinutes(hours.closeTime);

  let available: string[] = [];
  for (let m = openMinutes; m < closeMinutes; m += 60) {
    available.push(minutesToLabel(m));
  }

  const blocked = await prisma.blockedTime.findMany({
    where: { providerId, date },
  });

  for (const b of blocked) {
    if (!b.startTime || !b.endTime) {
      return []; // whole day blocked
    }
    const blockStart = timeToMinutes(b.startTime);
    const blockEnd = timeToMinutes(b.endTime);
    available = available.filter((label) => {
      const hourMinutes = Number(label.split(":")[0]) * 60;
      return hourMinutes < blockStart || hourMinutes >= blockEnd;
    });
  }

  const now = new Date();
  const isToday = date.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
  if (isToday) {
    const nowMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    available = available.filter((label) => Number(label.split(":")[0]) * 60 > nowMinutes);
  }

  return available;
}