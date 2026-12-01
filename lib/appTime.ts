// "Today" and "now" in the app timezone (APP_TIMEZONE), NOT in UTC.
export function getNowInAppTz(): { dateStr: string; minutes: number } {
  const tz = process.env.APP_TIMEZONE || "Asia/Manila";
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    // Bad APP_TIMEZONE value: fall back so the app does not crash
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  }
  const parts: Record<string, string> = {};
  for (const p of formatter.formatToParts(new Date())) parts[p.type] = p.value;
  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}
// Has this booking's start time already passed (in the app timezone)?
export function hasStarted(date: Date, time: Date): boolean {
  const now = getNowInAppTz();
  const dateStr = date.toISOString().slice(0, 10);
  const mins = time.getUTCHours() * 60 + time.getUTCMinutes();
  return dateStr < now.dateStr || (dateStr === now.dateStr && mins <= now.minutes);
}