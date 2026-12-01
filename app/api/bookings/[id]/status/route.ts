import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { sendBookingEmails } from "@/lib/bookingEmails";
import { hasStarted } from "@/lib/appTime";
import { PENDING_TTL_HOURS } from "@/lib/constants";

// PENDING can never be a target: nobody moves a booking back to PENDING
const statusSchema = z.object({
  status: z.enum(["CONFIRMED", "DECLINED", "CANCELLED", "COMPLETED"], {
    errorMap: () => ({
      message: "status must be one of CONFIRMED, DECLINED, CANCELLED, COMPLETED",
    }),
  }),
});

type Status = "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";

// Who may move a booking from one status to which others.
const CUSTOMER_RULES: Partial<Record<Status, Status[]>> = {
  PENDING: ["CANCELLED"],
  CONFIRMED: ["CANCELLED"],
};

const PROVIDER_RULES: Partial<Record<Status, Status[]>> = {
  PENDING: ["CONFIRMED", "DECLINED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
};

// PATCH /api/bookings/[id]/status  { status: "CANCELLED" }
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: params.id },
    include: { service: true },
  });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  const isOwningProvider =
    session.user.role === "PROVIDER" && booking.service.providerId === session.user.id;
  const isOwningCustomer =
    session.user.role === "CUSTOMER" && booking.customerId === session.user.id;

  if (!isOwningProvider && !isOwningCustomer) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status" },
      { status: 400 }
    );
  }

  const current = booking.status as Status;
  const next = parsed.data.status;

  // Final states can never change
  if (current === "DECLINED" || current === "CANCELLED" || current === "COMPLETED") {
    return NextResponse.json(
      { error: `This booking is already ${current} and can't be changed.` },
      { status: 400 }
    );
  }

  const rules = isOwningProvider ? PROVIDER_RULES : CUSTOMER_RULES;
  const allowed = rules[current] ?? [];
  if (!allowed.includes(next)) {
    const who = isOwningProvider ? "A provider" : "A customer";
    const options = allowed.length ? allowed.join(" or ") : "nothing";
    return NextResponse.json(
      {
        error: `${who} can't change a ${current} booking to ${next}. Allowed: ${options}.`,
      },
      { status: 400 }
    );
  }
    const started = hasStarted(booking.date, booking.time);

  if (next === "CONFIRMED") {
    if (started) {
      return NextResponse.json(
        { error: "This booking's start time has already passed. Decline it instead." },
        { status: 400 }
      );
    }
    const expired =
      Date.now() > booking.createdAt.getTime() + PENDING_TTL_HOURS * 60 * 60 * 1000;
    if (expired) {
      return NextResponse.json(
        { error: "This request expired and its slot may have been taken. Decline it and ask the customer to book again." },
        { status: 409 }
      );
    }
  }

  if (next === "COMPLETED" && !started) {
    return NextResponse.json(
      { error: "You can't mark a booking completed before it starts." },
      { status: 400 }
    );
  }

  if (isOwningCustomer && next === "CANCELLED" && started) {
    return NextResponse.json(
      { error: "This booking has already started, so it can't be cancelled." },
      { status: 400 }
    );
  }
  
  // Only update if the status is still what we just checked, so two people
  // changing the same booking at once can't skip the rules.
  const result = await prisma.booking.updateMany({
    where: { id: params.id, status: current },
    data: { status: next },
  });
  if (result.count === 0) {
    return NextResponse.json(
      { error: "This booking was just changed by someone else. Please refresh." },
      { status: 400 }
    );
  }

  if (next === "CONFIRMED") void sendBookingEmails(params.id, "CONFIRMED");
  else if (next === "DECLINED") void sendBookingEmails(params.id, "DECLINED");
  else if (next === "CANCELLED") {
    void sendBookingEmails(
      params.id,
      isOwningProvider ? "CANCELLED_BY_PROVIDER" : "CANCELLED_BY_CUSTOMER"
    );
  }

  const updated = await prisma.booking.findUnique({ where: { id: params.id } });
  return NextResponse.json(updated);
}