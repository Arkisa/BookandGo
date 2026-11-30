import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { BookingFileData } from "@/lib/calendarFile";
import { CURRENCY } from "@/lib/constants";

const clean = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, "?");

export async function buildReceiptPdf(b: BookingFileData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 600]);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const green = rgb(0.12, 0.35, 0.27);
  const ink = rgb(0.1, 0.12, 0.16);
  const grey = rgb(0.4, 0.45, 0.5);
  const { width, height } = page.getSize();
  const left = 50;

  // Header bar
  page.drawRectangle({ x: 0, y: height - 90, width, height: 90, color: green });
  page.drawText("BookandGo", { x: left, y: height - 52, size: 26, font: bold, color: rgb(1, 1, 1) });
  page.drawText("Booking Receipt", { x: left, y: height - 74, size: 12, font: regular, color: rgb(0.85, 0.92, 0.88) });

  const dateText = b.date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  const timeText = b.time.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

  const rows: [string, string][] = [
    ["Reference", b.id],
    ["Status", b.status],
    ["Service", b.serviceName],
    ["Provider", b.providerName],
    ["Customer", b.customerName],
    ["Date", dateText],
    ["Time", timeText],
    ["Duration", `${b.durationHours} ${b.durationHours === 1 ? "hour" : "hours"}`],
  ];

  let y = height - 135;
  for (const [label, value] of rows) {
    page.drawText(label, { x: left, y, size: 11, font: regular, color: grey });
    page.drawText(clean(value), { x: 170, y, size: 12, font: bold, color: ink });
    y -= 28;
  }

  // Notes (wrapped to fit the page)
  if (b.notes) {
    page.drawText("Notes", { x: left, y, size: 11, font: regular, color: grey });
    const words = clean(b.notes).split(/\s+/);
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (regular.widthOfTextAtSize(test, 12) > width - 170 - left) {
        page.drawText(line, { x: 170, y, size: 12, font: regular, color: ink });
        y -= 16;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) page.drawText(line, { x: 170, y, size: 12, font: regular, color: ink });
    y -= 28;
  }

  // Total
  y -= 6;
  page.drawLine({ start: { x: left, y }, end: { x: width - left, y }, thickness: 1, color: rgb(0.8, 0.82, 0.85) });
  y -= 30;
  page.drawText("Price", { x: left, y, size: 12, font: regular, color: grey });
  page.drawText(`${CURRENCY} ${b.price.toFixed(2)}`, { x: 170, y, size: 18, font: bold, color: green });

  // Footer
  page.drawText(
    `Generated on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}. Show this receipt to your provider on arrival.`,
    { x: left, y: 36, size: 9, font: regular, color: grey }
  );

  return pdf.save();
}