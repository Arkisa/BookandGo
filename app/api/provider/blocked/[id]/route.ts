import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const blocked = await prisma.blockedTime.findUnique({ where: { id: params.id } });
  if (!blocked || blocked.providerId !== session.user.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.blockedTime.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}