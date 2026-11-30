import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 200 = still active, 401 = not logged in, 403 = deactivated
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { status: true },
  });
  if (!user || user.status === "DEACTIVATED") {
    return NextResponse.json({ active: false }, { status: 403 });
  }
  return NextResponse.json({ active: true });
}