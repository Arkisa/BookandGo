# BookandGo

A service-booking platform. Customers book services from providers (for example computer shop seats or massage), and an admin manages accounts.

**Tech:** Next.js 14 + TypeScript, Tailwind CSS, PostgreSQL with Prisma, NextAuth, Nodemailer (email), Cloudinary (image uploads).

## What it contains

**Customer**
- Register and log in
- Browse and search providers
- View a provider's services and prices
- Pick a date and time, and request a booking
- Track bookings under My Bookings
- Upload a profile picture under My Profile
- Get email updates about their bookings

**Service provider**
- Edit the business profile (name, bio, picture)
- Add, hide, or delete services and prices
- Set weekly opening hours and blocked dates
- Confirm or decline booking requests
- See customer pictures and details on booking requests
- See bookings on a calendar
- Get an email when a customer requests a booking

**Admin**
- View all users
- Activate or deactivate accounts

**Everyone**
- Profile picture shown in the top navigation (initials are shown if there is no picture)

## Integrations

**1. Email notifications (Nodemailer + SMTP, for example Gmail)**

| When | Who gets the email |
| --- | --- |
| Customer requests a booking | Customer (received) and provider (new request) |
| Provider confirms | Customer |
| Provider declines | Customer |
| Customer cancels | Provider |
| Provider cancels | Customer |

If the SMTP settings are blank, emails are skipped and a message is logged. Bookings still work.

**2. Cloudinary image uploads**

Profile pictures for customers and providers are uploaded to Cloudinary. Each user has one picture, cropped to a square, and uploading again replaces it.

**Folders**
```
app/api/        API routes (auth, bookings, availability, providers, services, admin, account)
app/dashboard/  Pages for customer, provider, and admin
components/     Shared UI (navigation, sign out, avatar)
lib/            Prisma client, auth config, availability logic, session guard,
                mailer, booking emails, Cloudinary upload
prisma/         Database schema, migrations, seed script
middleware.ts   Role-based route protection
```

**Database tables:** `User`, `Service`, `BusinessHours`, `BlockedTime`, `Booking`.

## Run it

You need Node.js 18.17 or newer, PostgreSQL, Git, a Cloudinary account (free), and a Gmail account with an app password (for email).

1. Create an empty database named `bookandgo` (in pgAdmin: right-click Databases, then Create, then Database).
2. Run:
   ```bash
   git clone https://github.com/Arkisa/BookandGo.git
   cd BookandGo
   npm install
   ```
3. Copy `.env.example` to `.env` (`copy .env.example .env` on Windows, `cp .env.example .env` on Mac or Linux). Open `.env` and fill in:
   - `DATABASE_URL`: your PostgreSQL password
   - `NEXTAUTH_SECRET`: any long random text
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: from your Cloudinary dashboard under API Keys
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`: for Gmail, turn on 2-Step Verification, then create an app password at https://myaccount.google.com/apppasswords and use it as `SMTP_PASS`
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

To receive the test emails, register with addresses you can open. Gmail delivers `yourname+customer@gmail.com` and `yourname+provider@gmail.com` to the same inbox as `yourname@gmail.com`, so you can test both roles with one mailbox.

**Test the email integration**
1. Log in as the customer and book a service. Both inboxes get an email.
2. Log in as the provider and confirm or decline the request. The customer gets an email.
3. The terminal prints `[mail] sent to ...` for every email.

**Test the Cloudinary integration**
1. Log in as a provider and upload a picture on the Overview page.
2. Log in as a customer, open My profile, and upload a picture.
3. Both pictures appear in the top navigation.
4. Book a service as the customer. The provider sees the customer's picture on the Requests page.
5. In your Cloudinary dashboard, open Media Library, then `bookandgo/avatars`, to see the uploaded images.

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
This re-applies the migrations and re-creates the admin account. Pictures already uploaded to Cloudinary stay there until you delete them from the Media Library.
