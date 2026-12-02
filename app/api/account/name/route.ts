import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

// GET /api/account/name -> { firstName, lastName }
export async function GET() {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { firstName: true, lastName: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  return NextResponse.json(user);
}

const nameSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60, "First name is too long"),
  lastName: z.string().trim().min(1, "Last name is required").max(60, "Last name is too long"),
});

// PATCH /api/account/name -> { firstName, lastName, name }
export async function PATCH(req: Request) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }

  const parsed = nameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { firstName, lastName } = parsed.data;

  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: { firstName, lastName, name: `${firstName} ${lastName}` },
    select: { firstName: true, lastName: true, name: true },
  });

  return NextResponse.json(updated);
}