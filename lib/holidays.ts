// Public holidays from the Nager.Date API (https://date.nager.at), free, no API key
export type Holiday = { date: string; name: string; localName: string };

const COUNTRY = process.env.HOLIDAY_COUNTRY || "PH";
const CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map<number, { at: number; data: Holiday[] }>();

export async function getHolidaysForYear(year: number): Promise<Holiday[]> {
  const cached = cache.get(year);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;

  try {
    const res = await fetch(
      `https://date.nager.at/api/v3/PublicHolidays/${year}/${COUNTRY}`,
      { cache: "no-store", signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) throw new Error(`Nager.Date returned ${res.status}`);
    const data = (await res.json()) as Holiday[];
    cache.set(year, { at: Date.now(), data });
    return data;
  } catch (err) {
    // If the API is down, don't break booking: treat it as "no holidays"
    console.error("[holidays] lookup failed:", err);
    return cached?.data ?? [];
  }
}

export async function getHoliday(dateStr: string): Promise<Holiday | null> {
  const year = Number(dateStr.slice(0, 4));
  const list = await getHolidaysForYear(year);
  return list.find((h) => h.date === dateStr) ?? null;
}