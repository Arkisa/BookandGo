import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@bookandgo.test";
  const passwordHash = await bcrypt.hash("Admin12345", 10);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      name: "Admin User",
      firstName: "Admin",
      lastName: "User",
      email,
      passwordHash,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });
}

main().finally(() => prisma.$disconnect());