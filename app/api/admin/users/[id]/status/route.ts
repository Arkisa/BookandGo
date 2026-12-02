import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getActiveSession();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const status = (body as { status?: unknown })?.status;
  if (status !== "ACTIVE" && status !== "DEACTIVATED") {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: params.id } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (user.role === "ADMIN" || user.id === session.user.id) {
    return NextResponse.json({ error: "Cannot change an admin account" }, { status: 403 });
  }

  const updated = await prisma.user.update({
    where: { id: params.id },
    data: { status },
  });

  return NextResponse.json(updated);
}
