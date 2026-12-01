import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

async function requireProvider() {
  const session = await getActiveSession();
  if (!session) return { error: NextResponse.json({ error: "Not authorized" }, { status: 401 }) };
  if (session.user.role !== "PROVIDER") {
    return { error: NextResponse.json({ error: "Not authorized" }, { status: 403 }) };
  }
  return { session };
}

export async function GET() {
  const { session, error } = await requireProvider();
  if (error) return error;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { singleBookingAtATime: true },
  });
  return NextResponse.json(user);
}

const schema = z.object({ singleBookingAtATime: z.boolean() });

export async function PATCH(req: Request) {
  const { session, error } = await requireProvider();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "singleBookingAtATime must be a boolean" }, { status: 400 });
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { singleBookingAtATime: parsed.data.singleBookingAtATime },
    select: { singleBookingAtATime: true },
  });
  return NextResponse.json(user);
}