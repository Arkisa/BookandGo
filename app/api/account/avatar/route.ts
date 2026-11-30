import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { isCloudinaryConfigured, uploadAvatar } from "@/lib/cloudinary";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

// GET /api/account/avatar -> { name, profileImage }
export async function GET() {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, profileImage: true },
  });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  return NextResponse.json(user);
}

// POST /api/account/avatar (multipart form, field "image") -> { profileImage }
export async function POST(req: Request) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });

  if (!isCloudinaryConfigured()) {
    return NextResponse.json({ error: "Image uploads aren't set up yet." }, { status: 500 });
  }

  const formData = await req.formData();
  const file = formData.get("image");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json({ error: "Only JPG, PNG, or WEBP images are allowed" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Image must be under 5MB" }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const url = await uploadAvatar(buffer, session.user.id);

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: { profileImage: url },
      select: { profileImage: true },
    });

    return NextResponse.json({ profileImage: updated.profileImage });
  } catch (err) {
    console.error("[cloudinary] upload failed:", err);
    return NextResponse.json({ error: "Could not upload the image" }, { status: 500 });
  }
}