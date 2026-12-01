import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "12345678";

type DemoUser = {
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  password: string;
  age?: number;
  businessName?: string;
  bio?: string;
};

const users: DemoUser[] = [
  {
    email: "admin@gmail.com",
    firstName: "Admin",
    lastName: "User",
    role: "ADMIN",
    password: "Admin12345",
  },
  {
    email: "jocko.arquiza+customer1@gmail.com",
    firstName: "Bairon",
    lastName: "Wykes",
    role: "CUSTOMER",
    password: DEMO_PASSWORD,
    age: 22,
  },
  {
    email: "jocko.arquiza+customer2@gmail.com",
    firstName: "Varay",
    lastName: "Aurae",
    role: "CUSTOMER",
    password: DEMO_PASSWORD,
    age: 25,
  },
  {
    email: "jocko.arquiza+provider1@gmail.com",
    firstName: "Mica",
    lastName: "Earthborn",
    role: "PROVIDER",
    password: DEMO_PASSWORD,
    businessName: "Relax with Mica",
    bio: "Take a break and relax in Mica's Massage Parlor!",
  },
  {
    email: "jocko.arquiza+provider2@gmail.com",
    firstName: "Arthur",
    lastName: "Leywin",
    role: "PROVIDER",
    password: DEMO_PASSWORD,
    businessName: "Ley Gaming Cafe",
    bio: "High-end gaming PCs by the hour.",
  },
];

// Demo services, keyed by provider email
const services: Record<
  string,
  { name: string; description: string; price: number; durationHours: number }[]
> = {
  "jocko.arquiza+provider1@gmail.com": [
    { name: "Foot and Head Massage", description: "Classic foot and head massage.", price: 200, durationHours: 1 },
    { name: "Full Body Massage (Laying)", description: "Full body massage with essential oils while resting on a bed", price: 500, durationHours: 2 },
  ],
  "jocko.arquiza+provider2@gmail.com": [
    { name: "PC 1", description: "RTX gaming PC with a 144Hz monitor.", price: 60, durationHours: 1 },
    { name: "PC 2", description: "RTX gaming PC with a 144Hz monitor.", price: 60, durationHours: 1 },
  ],
};

const timeOnly = (t: string) => new Date(`1970-01-01T${t}:00.000Z`);

async function main() {
  for (const u of users) {
    const passwordHash = await bcrypt.hash(u.password, 10);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        name: `${u.firstName} ${u.lastName}`,
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        passwordHash,
        role: u.role,
        status: "ACTIVE",
        age: u.age,
        businessName: u.businessName,
        bio: u.bio,
      },
    });

    if (u.role !== "PROVIDER") continue;

    // Open Monday to Saturday, 9:00 AM to 6:00 PM (Sunday closed)
    for (let day = 0; day <= 6; day++) {
      const isClosed = day === 0;
      await prisma.businessHours.upsert({
        where: { providerId_dayOfWeek: { providerId: user.id, dayOfWeek: day } },
        update: {},
        create: {
          providerId: user.id,
          dayOfWeek: day,
          isClosed,
          openTime: timeOnly("09:00"),
          closeTime: timeOnly("18:00"),
        },
      });
    }

    for (const s of services[u.email] ?? []) {
      const exists = await prisma.service.findFirst({
        where: { providerId: user.id, name: s.name },
      });
      if (!exists) {
        await prisma.service.create({
          data: {
            providerId: user.id,
            name: s.name,
            description: s.description,
            price: s.price,
            durationHours: s.durationHours,
          },
        });
      }
    }
  }

  console.log("Seeded demo accounts.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());