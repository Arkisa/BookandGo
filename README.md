# BookandGo (rebuilt)

A rebuild of the BookandGo booking platform.

- **Framework:** Next.js 14 (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** next-auth (not yet wired up — see `middleware.ts`)

## What's included

- **Auth**: register (`/register`) and login (`/login`) with bcrypt-hashed
  passwords via NextAuth credentials, role-based redirect after login
- **Route protection**: `middleware.ts` blocks `/dashboard/*` routes by role
  using the real session, redirecting to `/login` or `/access-denied`
- **Customer**: browse/search visible services, view a service and its open
  slots, request a booking, track booking status under "My bookings"
- **Provider**: add/hide/delete services, open new availability slots,
  accept or decline incoming booking requests
- **Admin**: view all users, activate/deactivate accounts
- `prisma/schema.prisma` — data model: User, Service, AvailabilitySlot, Booking
- `lib/prisma.ts` / `lib/auth.ts` — shared Prisma client and NextAuth config
