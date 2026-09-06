import { NextResponse } from "next/server";
import { getAvailableHours } from "@/lib/availability";

// GET /api/availability?providerId=xyz&date=YYYY-MM-DD -> bookable hours that day
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const providerId = searchParams.get("providerId");
  const date = searchParams.get("date");

  if (!providerId || !date) {
    return NextResponse.json({ error: "providerId and date are required" }, { status: 400 });
  }

  const hours = await getAvailableHours(providerId, date);
  return NextResponse.json(hours);
}