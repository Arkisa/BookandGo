import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir, unlink } from "fs/promises";
import path from "path";

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES: Record<string, { extension: string; mimeType: string }> = {
  jpeg: { extension: "jpg", mimeType: "image/jpeg" },
  png: { extension: "png", mimeType: "image/png" },
  webp: { extension: "webp", mimeType: "image/webp" },
};

function detectImageType(buffer: Buffer): keyof typeof ALLOWED_TYPES | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return "png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

function getPreviousUploadPath(profileImage: string | null, uploadsDir: string): string | null {
  if (!profileImage || !profileImage.startsWith("/uploads/")) return null;

  const relativePath = profileImage.slice("/uploads/".length);
  const segments = relativePath.split("/");
  if (
    !relativePath ||
    profileImage.includes("\\") ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    return null;
  }

  const filePath = path.resolve(uploadsDir, ...segments);
  const pathFromUploads = path.relative(uploadsDir, filePath);
  if (
    !pathFromUploads ||
    pathFromUploads === ".." ||
    pathFromUploads.startsWith(`..${path.sep}`) ||
    path.isAbsolute(pathFromUploads)
  ) {
    return null;
  }
  return filePath;
}

export async function POST(req: Request) {
  const session = await getActiveSession();
  if (!session) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  if (session.user.role !== "PROVIDER") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get("image");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  const allowedMimeTypes = Object.values(ALLOWED_TYPES).map(({ mimeType }) => mimeType);
  if (!allowedMimeTypes.includes(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, or WEBP images are allowed" },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "Image must be under 5MB" }, { status: 400 });
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const detectedType = detectImageType(buffer);
  const detectedImage = detectedType ? ALLOWED_TYPES[detectedType] : null;
  if (!detectedType || !detectedImage || detectedImage.mimeType !== file.type) {
    return NextResponse.json(
      { error: "Image contents do not match the selected file type" },
      { status: 400 }
    );
  }

  // This upload directory requires writable disk storage and is not suitable for Vercel-style hosts.
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  const uploadDir = path.join(process.cwd(), "public", "uploads", "providers");
  await mkdir(uploadDir, { recursive: true });

  const filename = `${session.user.id}-${Date.now()}.${detectedImage.extension}`;
  await writeFile(path.join(uploadDir, filename), buffer);

  const publicUrl = `/uploads/providers/${filename}`;

  const previousProfile = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { profileImage: true },
  });
  const updated = await prisma.user.update({
    where: { id: session.user.id },
    data: { profileImage: publicUrl },
  });

  const previousUploadPath = getPreviousUploadPath(previousProfile?.profileImage ?? null, uploadsDir);
  if (previousUploadPath) {
    try {
      await unlink(previousUploadPath);
    } catch (error) {
      console.error("Failed to delete previous provider profile image", error);
    }
  }

  return NextResponse.json({ profileImage: updated.profileImage });
}