// Helpers for the "Add to Google Calendar" link and the PDF receipt.

export type BookingFileData = {
  id: string;
  status: string;
  date: Date; // stored as UTC midnight of the booking day
  time: Date; // stored as 1970-01-01 at the booking's wall-clock time (UTC)
  notes: string | null;
  serviceName: string;
  price: number;
  durationHours: number;
  providerName: string;
  customerName: string;
};

const DEFAULT_TZ = "Asia/Manila";

function tzOffsetMinutes(utcMs: number, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second")
  );
  return (asUtc - utcMs) / 60000;
}

// Turns "this wall-clock time in the app timezone" into the real UTC moment
function localToUtc(y: number, m: number, d: number, h: number, mi: number, tz: string) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const off1 = tzOffsetMinutes(guess, tz);
  let utc = guess - off1 * 60000;
  const off2 = tzOffsetMinutes(utc, tz);
  if (off2 !== off1) utc = guess - off2 * 60000;
  return new Date(utc);
}

const pad = (n: number) => String(n).padStart(2, "0");

function formatUtc(d: Date) {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

// Link that opens Google Calendar with the booking prefilled
export function buildGoogleCalendarUrl(b: BookingFileData) {
  const args = [
    b.date.getUTCFullYear(),
    b.date.getUTCMonth() + 1,
    b.date.getUTCDate(),
    b.time.getUTCHours(),
    b.time.getUTCMinutes(),
  ] as const;

  let start: Date;
  try {
    start = localToUtc(...args, process.env.APP_TIMEZONE || DEFAULT_TZ);
  } catch {
    start = localToUtc(...args, DEFAULT_TZ);
  }
  const end = new Date(start.getTime() + Math.max(1, b.durationHours || 1) * 3600000);

  const details = [
    `Booking with ${b.providerName}.`,
    `Customer: ${b.customerName}`,
    b.notes ? `Notes: ${b.notes}` : null,
    `Reference: ${b.id}`,
  ]
    .filter(Boolean)
    .join("\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${b.serviceName} with ${b.providerName}`,
    dates: `${formatUtc(start)}/${formatUtc(end)}`,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}