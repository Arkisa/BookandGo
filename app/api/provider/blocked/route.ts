import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const blocked = await prisma.blockedTime.findMany({
    where: { providerId: session.user.id, date: { gte: new Date(new Date().toDateString()) } },
    orderBy: { date: "asc" },
  });

  return NextResponse.json(blocked);
}

const createBlockedSchema = z.object({
  date: z.string(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = createBlockedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 }
    );
  }

  const { date, startTime, endTime } = parsed.data;

  const blocked = await prisma.blockedTime.create({
    data: {
      providerId: session.user.id,
      date: new Date(`${date}T00:00:00.000Z`),
      startTime: startTime ? new Date(`1970-01-01T${startTime}:00Z`) : null,
      endTime: endTime ? new Date(`1970-01-01T${endTime}:00Z`) : null,
    },
  });

  return NextResponse.json(blocked, { status: 201 });
}