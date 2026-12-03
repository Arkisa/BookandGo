# BookandGo

A service-booking platform. Customers book time slots with service providers (for example computer shop seats, massage, or haircuts), providers manage their own services and schedule, and an admin manages accounts.

**Tech:** Next.js 14 (App Router) + TypeScript, Tailwind CSS, PostgreSQL with Prisma, NextAuth (credentials + JWT sessions), Zod validation, Nodemailer (email), Cloudinary (image uploads), pdf-lib (PDF receipts).

## Features

### Customer
- Register and log in
- Browse and search providers (by business name, provider name, or service name)
- Open a provider's page to see their services, prices, and durations
- Pick a date and see only the time slots that are actually open
- Request a booking with optional notes (up to 500 characters)
- Track bookings under **My bookings**, with the date, time (for example 3:00 PM), duration, price, and a colored status
- Cancel a pending or confirmed booking from **My bookings** (you are asked to confirm first)
- **Add to Google Calendar** and **download a PDF receipt** for confirmed or completed bookings
- Change their name and upload a profile picture under **My profile**
- Get email updates about their bookings

### Service provider
- **Overview** shows a live preview of the business page exactly as customers see it (picture, business name, bio, and visible services with prices and durations), so you can check your changes. It also shows a warning when the business is hidden, how many services are hidden, and the number of pending requests.
- Edit the business profile (business name, bio, picture) under **Business profile**
- **Hide or show the whole business** from customer search with one button on the Business profile page
- Manage offerings under **Services**: add, edit, hide, or delete services, each with a name, description, price, and a duration of 1 to 12 hours
- Optional **one booking at a time** setting: when on, a booking on any service blocks all of the provider's other services at the same time
- Set weekly opening hours (on the hour) and block specific dates or time ranges under **Availability**
- Confirm or decline booking requests under **Requests**, then mark confirmed bookings as completed or cancel them
- See customer pictures and details on booking requests
- See all bookings on a **Calendar** with Month, Week, and Day views
- Download a PDF receipt for confirmed or completed bookings
- Get an email when a customer requests or cancels a booking

### Admin
- **Dashboard stats:** number of active users, inactive (deactivated) users, visible services (listed providers), and hidden services (unlisted providers)
- **User list:** first name, last name, email, age, role, and status of every non-admin user
- **Activate or deactivate** a user (with a confirmation before deactivating). A deactivated user is sent to an "account deactivated" page on their next click and can no longer log in.
- **Services list:** every provider with business name, email, biography, and whether they are visible to customers
- Admin accounts cannot be deactivated, and an admin cannot change their own account

### Everyone
- Profile picture shown in the top navigation (initials are shown if there is no picture)
- Role-based route protection: each role can only open its own dashboard
- Page transitions and small animations (they respect the "reduce motion" setting of the device)

## How booking works

**Booking statuses:** `PENDING`, `CONFIRMED`, `DECLINED`, `CANCELLED`, `COMPLETED`.

| Who | From | Can change to |
| --- | --- | --- |
| Customer | Pending | Cancelled |
| Customer | Confirmed | Cancelled |
| Provider | Pending | Confirmed, Declined |
| Provider | Confirmed | Completed, Cancelled |

Declined, cancelled, and completed bookings are final.

**Booking limits** (set in `lib/constants.ts`):
- A slot must start at least **60 minutes** from now.
- A customer can hold at most **3** live pending requests at once.
- A pending request expires after **24 hours**. After that it stops blocking its slot and can no longer be confirmed.
- Prices are shown in PHP.

**A time slot is offered only if all of these are true:**
- The service is visible, and its provider is active and listed
- The whole booking (start time plus the service's duration) fits inside that day's opening hours
- It does not overlap a blocked date or time range
- It does not overlap a pending or confirmed booking of the **same service** (for example "PC 1" and "PC 2" are separate services, so they can be booked at the same time). If the provider turned on **one booking at a time**, it must not overlap any of the provider's bookings.
- It is in the future, using the app timezone (`APP_TIMEZONE`)

The availability check and the booking are saved in one serializable database transaction, so if two customers try to book the same slot at the same moment, only one succeeds.

## Integrations

**External integrations**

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

Profile pictures for customers and providers are uploaded to Cloudinary (JPG, PNG, or WEBP, up to 5 MB). Each user has one picture, cropped to a 400x400 square around the face, and uploading again replaces it. If Cloudinary is not configured, uploads return an error and the rest of the app still works.

**Custom integrations**

**3. Add to Google Calendar**

For confirmed bookings, the app redirects to a Google Calendar "new event" page with the service, provider, customer, notes, and booking reference already filled in. The event length matches the service duration, and times use `APP_TIMEZONE`. This is a prefilled link, so no Google login or API key is needed.

**4. PDF receipts**

Confirmed and completed bookings can be downloaded as a PDF receipt (reference, status, service, provider, customer, date, time, duration, notes, and price). Only the customer or provider on that booking can download it.

## Project structure

```
app/api/        API routes (auth, register, bookings, availability, providers,
                provider settings, services, holidays, admin, account)
app/dashboard/  Pages for customer, provider, and admin
components/     Shared UI (navigation, sign out, avatar, deactivation guard)
lib/            Prisma client, auth config, session guard, availability logic,
                mailer, booking emails, Cloudinary upload,
                Google Calendar link, PDF receipt, constants
prisma/         Database schema, migrations, seed script
middleware.ts   Role-based route protection for /dashboard
```

**Database tables:** `User`, `Service`, `BusinessHours`, `BlockedTime`, `Booking`.

## Run it locally

You need Node.js 18.17 or newer, PostgreSQL, Git, a Cloudinary account (free), and a Gmail account with an app password (for email).

1. Create an empty database named `bookandgo` (in pgAdmin: right-click Databases, then Create, then Database).
2. Run:
   ```bash
   git clone https://github.com/Arkisa/BookandGo.git
   cd BookandGo
   npm install
   ```
3. Copy `.env.example` to `.env` (`copy .env.example .env` on Windows, `cp .env.example .env` on Mac or Linux). Open `.env` and fill in the values from the table below.
4. Run:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```
5. Open http://localhost:3000

Never commit your `.env` file, and never share its contents. If a key or password leaks, revoke it and create a new one.

### Environment variables

| Variable | What it is |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string, like `postgresql://user:password@localhost:5432/bookandgo`. Write the real password with **no** `<` `>` around it. Special characters in the password must be URL-encoded (`@` becomes `%40`). |
| `NEXTAUTH_SECRET` | Any long random text (for example the output of `openssl rand -base64 32`). |
| `NEXTAUTH_URL` | The public address of the site. Use `http://localhost:3000` locally and your real domain (for example `https://bookandgo.dcism.org`) when deployed. If this is wrong, login and logout redirect to the wrong place. |
| `APP_TIMEZONE` | Timezone used on the server for "today", "in the past", and calendar events. Default `Asia/Manila`. Use an IANA name such as `America/New_York`. |
| `NEXT_PUBLIC_APP_TIMEZONE` | Same timezone, used by the browser pages. Keep it the same as `APP_TIMEZONE`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Email settings. For Gmail, turn on 2-Step Verification, then create an app password at https://myaccount.google.com/apppasswords and use it as `SMTP_PASS`. Leave blank to skip emails. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | From your Cloudinary dashboard under API Keys. Leave blank to disable picture uploads. |

`NEXT_PUBLIC_*` values are baked in at build time, so run `npm run build` again after changing them.

## Deploy to a server

**First time**

1. Upload or clone the project, then create the `.env` on the server (set `NEXTAUTH_URL` to the public domain).
2. Run:
   ```bash
   npm install
   npx prisma generate
   npx prisma db push
   npx prisma db seed
   npm run build
   ```
   Use `npx prisma migrate deploy` instead of `db push` only if the database was created with migrations. If it fails with error `P3005`, the database already has tables, so use `db push`.
3. Start the app on your assigned port. Next uses port 3000 by default, which may already be taken on a shared server:
   ```bash
   npx next start -p 20347
   ```
   Or set it once in `package.json` so `npm start` works:
   ```json
   "start": "next start -p 20347"
   ```
   If you call it through npm, the flag needs `--`: `npm start -- -p 20347`.
4. Keep it running after you close the terminal with PM2:
   ```bash
   pm2 start npm --name bookandgo -- start
   pm2 save
   ```

**Updating a deployed site**

On your own computer, commit and push:
```bash
git add .
git commit -m "describe your change"
git push
```

Then on the server:
```bash
cd ~/bookandgo.dcism.org
git pull
npm install
npx prisma generate
npm run build
pm2 restart bookandgo --update-env
```

Also run `npx prisma db push` if you changed `prisma/schema.prisma`.

If the server folder is not a git repo yet (`fatal: not a git repository`), connect it once:
```bash
cd ~/bookandgo.dcism.org
git init
git branch -M main
git remote add origin https://github.com/Arkisa/BookandGo.git
git fetch origin
git reset --hard origin/main
git branch --set-upstream-to=origin/main main
```
This keeps `.env` and `node_modules`. Check the start script afterwards, because the pull can bring back plain `next start`.

**What needs a restart**
- Seeding or changing data in the database: nothing to restart.
- Changing `.env`: `pm2 restart bookandgo --update-env`.
- Changing code: `npm run build`, then `pm2 restart bookandgo`.

**If the site stops working**
- `pm2 list` shows whether the app is `online`. If the list is empty, the server restarted. Start it again with the PM2 command above.
- `pm2 logs bookandgo --lines 50` shows why it crashed.
- `EADDRINUSE` means the port is taken (wrong port in the start script, or an old copy is still running: `lsof -i :20347`).
- `P1000` means the database login is wrong. Check `DATABASE_URL`.

## How to test it

**Demo accounts** (created by `npx prisma db seed`, safe to run again)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@gmail.com` | `Admin12345` |
| Customer | `jocko.arquiza+customer1@gmail.com` | `12345678` |
| Customer | `jocko.arquiza+customer2@gmail.com` | `12345678` |
| Provider (Relax with Mica) | `jocko.arquiza+provider1@gmail.com` | `12345678` |
| Provider (Ley Gaming Cafe) | `jocko.arquiza+provider2@gmail.com` | `12345678` |

The providers come with sample services and opening hours (Monday to Saturday, 9 AM to 6 PM). The seed only creates accounts that do not exist yet. It does not reset the password of an account that already exists, so delete the old user first if you need a fresh password.

Gmail delivers `yourname+anything@gmail.com` to the same inbox as `yourname@gmail.com`, so all demo emails arrive in one mailbox. Addresses ending in `.test` or made-up domains cannot receive mail.

You can also register your own accounts at `/register` (password 8+ characters).

Use a normal browser window for one account and a private window for another, so you can stay logged in as both.

**Try the full booking flow**
1. As the provider: on **Services**, add a service (or use a seeded one). On **Availability**, open at least one weekday and set the hours.
2. As the customer: open the provider, pick the service and a date, choose a time slot, and request the booking.
3. As the provider: open **Requests** and confirm it. The booking appears on **Calendar**.
4. As the customer: on **My bookings**, use **Add to Google Calendar** and **Download receipt**, or click **Cancel booking** (you are asked to confirm first).
5. As the provider: mark the booking **completed** after it happens.

**Test the provider Overview preview**
1. Log in as a provider and open **Business profile**. Change the business name or bio and click **Update Details**.
2. Open **Overview**. The preview shows the new name and bio, the same way a customer sees them.
3. On **Services**, hide a service. On **Overview**, it disappears from the preview and a note shows how many services are hidden.
4. On **Business profile**, click **Hide Service**. **Overview** now shows a warning that customers can't see the business.

**Test the email integration**
1. Log in as the customer and book a service. Both inboxes get an email.
2. Log in as the provider and confirm or decline the request. The customer gets an email.
3. The server log prints `[mail] sent to ...` for every email.

**Test the Cloudinary integration**
1. Log in as a provider and upload a picture on the **Business profile** page.
2. Log in as a customer, open My profile, and upload a picture.
3. Both pictures appear in the top navigation. The provider's picture also shows in the **Overview** preview.
4. Book a service as the customer. The provider sees the customer's picture on the Requests page.
5. In your Cloudinary dashboard, open Media Library, then `bookandgo/avatars`, to see the uploaded images.

**Test changing the name**
1. Log in as a customer and open **My profile**.
2. Change the first or last name and click **Save name**.
3. The name in the top navigation updates. New booking emails and receipts use the new name.

**Test the admin dashboard**
1. Log in as the admin. The stats cards show active users, inactive users, visible services, and hidden services.
2. In the user list, click **Deactivate** on a customer and confirm. The stats update. That user is sent to the "account deactivated" page on their next click and can no longer log in.
3. Click **Activate** to restore the user.
4. As a provider, click **Hide Service** on the **Business profile** page. The Services list on the admin page shows that provider as not visible, and the business disappears from the customer's search.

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

For the full list of test cases, see the "BookandGo Test Cases" document.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Build and run the production version |
| `npm run lint` | Run ESLint |
| `npm run prisma:migrate` | Create and apply a migration (`prisma migrate dev`) |
| `npm run prisma:generate` | Regenerate the Prisma client |
| `npm run prisma:studio` | Open the database viewer |
| `npx prisma db seed` | Create the demo accounts |
| `npx prisma db push` | Sync the database to `schema.prisma` (use on a server) |

## Reset everything

To wipe the database and start clean:
```bash
npx prisma migrate reset
```
This re-applies the migrations and re-runs the seed. Pictures already uploaded to Cloudinary stay there until you delete them from the Media Library.