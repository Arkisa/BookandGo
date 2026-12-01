import { NextResponse } from "next/server";
import { getHoliday, getHolidaysForYear } from "@/lib/holidays";
import { isValidDateStr } from "@/lib/availability";

// GET /api/holidays?year=2026 -> { holidays: [{ date, name }, ...] }
// GET /api/holidays?date=YYYY-MM-DD -> { holiday: "Christmas Day" } or { holiday: null }
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;

  const yearParam = params.get("year");
  if (yearParam) {
    const year = Number(yearParam);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return NextResponse.json({ error: "year must be between 2000 and 2100" }, { status: 400 });
    }
    const list = await getHolidaysForYear(year);
    return NextResponse.json({
      holidays: list.map((h) => ({ date: h.date, name: h.name })),
    });
  }

  const date = params.get("date");
  if (!date || !isValidDateStr(date)) {
    return NextResponse.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  }
  const holiday = await getHoliday(date);
  return NextResponse.json({ holiday: holiday?.name ?? null });
}