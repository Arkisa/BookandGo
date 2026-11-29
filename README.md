# BookandGo

A service-booking platform. Customers book services from providers (for example computer shop seats or massage), and an admin manages accounts.

**Tech:** Next.js 14 + TypeScript, Tailwind CSS, PostgreSQL with Prisma, NextAuth.

## What it contains

**Customer**
- Register and log in
- Browse and search providers
- View a provider's services and prices
- Pick a date and time, and request a booking
- Track bookings under My Bookings

**Service provider**
- Edit the business profile (name, bio, picture)
- Add, hide, or delete services and prices
- Set weekly opening hours and blocked dates
- Confirm or decline booking requests
- See bookings on a calendar

**Admin**
- View all users
- Activate or deactivate accounts

**Folders**
```
app/api/        API routes (auth, bookings, availability, providers, services, admin)
app/dashboard/  Pages for customer, provider, and admin
components/     Shared UI (navigation, sign out)
lib/            Prisma client, auth config, availability logic, session guard
prisma/         Database schema, migrations, seed script
middleware.ts   Role-based route protection
```

**Database tables:** `User`, `Service`, `BusinessHours`, `BlockedTime`, `Booking`.

## Run it

You need Node.js 18.17 or newer, PostgreSQL, and Git.

1. Create an empty database named `bookandgo` (in pgAdmin: right-click Databases, then Create, then Database).
2. Run:
   ```bash
   git clone https://github.com/Arkisa/BookandGo.git
   cd BookandGo
   npm install
   ```
3. Copy `.env.example` to `.env` (`copy .env.example .env` on Windows, `cp .env.example .env` on Mac or Linux). Open `.env` and set your PostgreSQL password in `DATABASE_URL` and any long random text for `NEXTAUTH_SECRET`.
4. Run:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```
5. Open http://localhost:3000

Never commit your `.env` file.

## How to test it

**Test accounts**

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@bookandgo.test` | `Admin12345` (created by the seed) |
| Customer | register your own at `/register` | your choice (8+ characters) |
| Provider | register your own at `/register` | your choice (8+ characters) |

Use a normal browser window for one account and a private window for another, so you can stay logged in as both.

**Check the database**
```bash
npx prisma studio
```
Open the `User` and `Booking` tables to see the saved data.

**Check the code builds**
```bash
npm run build
```
It should finish without errors.

## Reset everything

To wipe the database and start clean:
```bash
npx prisma migrate reset
```
This re-applies the migrations and re-creates the admin account.
