import { NextResponse } from "next/server";
import { getHoliday } from "@/lib/holidays";
import { isValidDateStr } from "@/lib/availability";

// GET /api/holidays?date=YYYY-MM-DD -> { holiday: "Christmas Day" } or { holiday: null }
export async function GET(req: Request) {
  const date = new URL(req.url).searchParams.get("date");
  if (!date || !isValidDateStr(date)) {
    return NextResponse.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  }
  const holiday = await getHoliday(date);
  return NextResponse.json({ holiday: holiday?.name ?? null });
}