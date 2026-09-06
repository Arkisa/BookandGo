import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const service = await prisma.service.findUnique({ where: { id: params.id } });
  if (!service || service.providerId !== session.user.id) {
    return NextResponse.json({ error: "Service not found" }, { status: 404 });
  }

  const updated = await prisma.service.update({
    where: { id: params.id },
    data: { isVisible: !service.isVisible },
  });

  return NextResponse.json(updated);
}
