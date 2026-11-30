import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { getBookingForUser } from "@/lib/bookingFiles";
import { buildGoogleCalendarUrl } from "@/lib/calendarFile";

// GET /api/bookings/[id]/google-calendar -> redirects to Google Calendar with the event prefilled
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const booking = await getBookingForUser(params.id, session.user.id, session.user.role);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  if (booking.status !== "CONFIRMED") {
    return NextResponse.json(
      { error: "Only confirmed bookings can be added to a calendar" },
      { status: 400 }
    );
  }

  return NextResponse.redirect(buildGoogleCalendarUrl(booking));
}