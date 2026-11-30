console.log("[mail debug]", {
  host: !!process.env.SMTP_HOST,
  user: !!process.env.SMTP_USER,
  pass: !!process.env.SMTP_PASS,
});

import nodemailer from "nodemailer";

type MailInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;

  const port = Number(process.env.SMTP_PORT ?? 587);
  transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
  return transporter;
}

export async function sendMail({ to, subject, html, text }: MailInput) {
  const t = getTransporter();
  if (!t) {
    console.warn(`[mail] SMTP not configured, skipped email to ${to}: "${subject}"`);
    return false;
  }

  try {
    await t.sendMail({
      from: process.env.MAIL_FROM ?? `BookandGo <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text,
    });
    console.log(`[mail] sent to ${to}: "${subject}"`);
    return true;
  } catch (err) {
    console.error(`[mail] failed to send to ${to}:`, err);
    return false;
  }
}