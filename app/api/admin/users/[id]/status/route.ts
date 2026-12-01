import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({ where: { id: params.id } });
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (user.role === "ADMIN") {
    return NextResponse.json({ error: "Admins cannot be deactivated" }, { status: 403 });
  }

  const newStatus = user.status === "DEACTIVATED" ? "ACTIVE" : "DEACTIVATED";
  const updated = await prisma.user.update({
    where: { id: params.id },
    data: { status: newStatus },
  });

  return NextResponse.json(updated);
}
