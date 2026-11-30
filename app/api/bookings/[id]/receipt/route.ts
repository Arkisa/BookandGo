import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { getBookingForUser } from "@/lib/bookingFiles";
import { buildReceiptPdf } from "@/lib/receiptPdf";

// GET /api/bookings/[id]/receipt -> downloads a PDF receipt
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const booking = await getBookingForUser(params.id, session.user.id, session.user.role);
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });

  if (booking.status !== "CONFIRMED" && booking.status !== "COMPLETED") {
    return NextResponse.json(
      { error: "Receipts are only available for confirmed or completed bookings" },
      { status: 400 }
    );
  }

  const pdf = await buildReceiptPdf(booking);

  return new Response(Buffer.from(pdf) as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="bookandgo-receipt-${booking.id}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}