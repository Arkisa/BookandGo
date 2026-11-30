import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";

export type BookingEmailEvent =
  | "REQUESTED"
  | "CONFIRMED"
  | "DECLINED"
  | "CANCELLED_BY_CUSTOMER"
  | "CANCELLED_BY_PROVIDER";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(t: Date) {
  return t.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function layout(title: string, intro: string, rows: [string, string][]) {
  const details = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#64748b">${esc(k)}</td><td style="padding:6px 0"><strong>${esc(v)}</strong></td></tr>`
    )
    .join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#0f172a">
  <h2 style="margin:0 0 12px">${esc(title)}</h2>
  <p style="margin:0 0 16px">${esc(intro)}</p>
  <table style="border-collapse:collapse;font-size:14px">${details}</table>
  <p style="margin-top:24px;font-size:12px;color:#94a3b8">Sent by BookandGo</p>
</div>`;
  const text = `${title}\n\n${intro}\n\n${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n`;
  return { html, text };
}

export async function sendBookingEmails(bookingId: string, event: BookingEmailEvent) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: { select: { name: true, email: true } },
        service: {
          include: { provider: { select: { name: true, email: true, businessName: true } } },
        },
      },
    });
    if (!booking) return;

    const provider = booking.service.provider;
    const providerName = provider.businessName || provider.name;
    const rows: [string, string][] = [
      ["Service", booking.service.name],
      ["Provider", providerName],
      ["Customer", booking.customer.name],
      ["Date", formatDate(booking.date)],
      ["Time", formatTime(booking.time)],
    ];
    if (booking.notes) rows.push(["Notes", booking.notes]);

    const jobs: Promise<boolean>[] = [];
    const send = (to: string, subject: string, title: string, intro: string) => {
      const { html, text } = layout(title, intro, rows);
      jobs.push(sendMail({ to, subject, html, text }));
    };

    switch (event) {
      case "REQUESTED":
        send(
          booking.customer.email,
          `Booking request sent: ${booking.service.name}`,
          "We got your booking request",
          `Hi ${booking.customer.name}, your request was sent to ${providerName}. You'll get another email once they respond.`
        );
        send(
          provider.email,
          `New booking request: ${booking.service.name}`,
          "You have a new booking request",
          `${booking.customer.name} requested a booking. Open your dashboard to confirm or decline it.`
        );
        break;
      case "CONFIRMED":
        send(
          booking.customer.email,
          `Booking confirmed: ${booking.service.name}`,
          "Your booking is confirmed",
          `Good news, ${booking.customer.name}! ${providerName} confirmed your booking.`
        );
        break;
      case "DECLINED":
        send(
          booking.customer.email,
          `Booking declined: ${booking.service.name}`,
          "Your booking was declined",
          `Sorry ${booking.customer.name}, ${providerName} couldn't accept this booking. You can pick another time.`
        );
        break;
      case "CANCELLED_BY_CUSTOMER":
        send(
          provider.email,
          `Booking cancelled: ${booking.service.name}`,
          "A booking was cancelled",
          `${booking.customer.name} cancelled this booking.`
        );
        break;
      case "CANCELLED_BY_PROVIDER":
        send(
          booking.customer.email,
          `Booking cancelled: ${booking.service.name}`,
          "Your booking was cancelled",
          `${providerName} cancelled this booking. We're sorry for the inconvenience.`
        );
        break;
    }

    await Promise.all(jobs);
  } catch (err) {
    console.error("[mail] could not build booking email:", err);
  }
}