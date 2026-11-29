import { NextResponse } from "next/server";
import { getAvailableHours, isValidDateStr } from "@/lib/availability";

// GET /api/availability?serviceId=xyz&date=YYYY-MM-DD -> ["09:00", "10:00", ...]
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const serviceId = searchParams.get("serviceId");
  const date = searchParams.get("date");

  if (!serviceId || !date) {
    return NextResponse.json({ error: "serviceId and date are required" }, { status: 400 });
  }
  if (!isValidDateStr(date)) {
    return NextResponse.json({ error: "date must be a real date in YYYY-MM-DD format" }, { status: 400 });
  }

  const hours = await getAvailableHours(serviceId, date);
  return NextResponse.json(hours);
}
