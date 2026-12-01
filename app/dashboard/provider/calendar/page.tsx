"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getNowInAppTz } from "@/lib/appTime";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

type Booking = {
  id: string;
  status: string;
  date: string;
  time: string;
  notes: string | null;
  service: { name: string; durationHours?: number | null };
  customer: { name: string; email: string };
};
type View = "MONTH" | "WEEK" | "DAY";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatDateKey(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function parseDateKey(key: string) {
  return {
    year: Number(key.slice(0, 4)),
    month: Number(key.slice(5, 7)) - 1,
    day: Number(key.slice(8, 10)),
  };
}

function todayKey() {
  return getNowInAppTz().dateStr;
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function weekdayFor(key: string) {
  const { year, month, day } = parseDateKey(key);
  return new Date(Date.UTC(year, month, day)).getUTCDay();
}

function addDays(key: string, amount: number) {
  const { year, month, day } = parseDateKey(key);
  const date = new Date(Date.UTC(year, month, day + amount));
  return formatDateKey(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function addMonths(key: string, amount: number) {
  const { year, month, day } = parseDateKey(key);
  const totalMonths = year * 12 + month + amount;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12;
  return formatDateKey(nextYear, nextMonth, Math.min(day, daysInMonth(nextYear, nextMonth)));
}

function formatMonthYear(key: string) {
  const { year, month } = parseDateKey(key);
  return `${MONTH_NAMES[month]} ${year}`;
}

function formatLongDate(key: string) {
  const { year, month, day } = parseDateKey(key);
  return `${WEEKDAY_NAMES[weekdayFor(key)]}, ${MONTH_NAMES[month]} ${day}, ${year}`;
}

function formatShortDate(key: string) {
  const { year, month, day } = parseDateKey(key);
  return `${MONTH_NAMES[month].slice(0, 3)} ${day}, ${year}`;
}

function bookingDayKey(booking: Booking) {
  return booking.date.slice(0, 10);
}

function bookingTime(booking: Booking) {
  return booking.time.slice(11, 16);
}

function isDisplayedBooking(booking: Booking) {
  return booking.status === "PENDING" || booking.status === "CONFIRMED";
}

function bookingStyle(booking: Booking) {
  return booking.status === "PENDING"
    ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
    : "border-forest/30 bg-forest/10 text-forest hover:bg-forest/20";
}

export default function ProviderCalendarPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [view, setView] = useState<View>("MONTH");
  const [anchorDay, setAnchorDay] = useState(todayKey);
  const [selectedMonthDay, setSelectedMonthDay] = useState<string | null>(null);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const loadedYears = useRef<Set<number>>(new Set());
  const [holidays, setHolidays] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;

    async function loadBookings() {
      try {
        const res = await fetch("/api/bookings");
        const data = (await res.json()) as Booking[] | { error?: string };
        if (!res.ok) {
          throw new Error(
            !Array.isArray(data) && typeof data.error === "string"
              ? data.error
              : "Could not load bookings."
          );
        }
        if (!Array.isArray(data)) throw new Error("Could not load bookings.");
        if (active) {
          setBookings(data.filter(isDisplayedBooking));
          setLoadError("");
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Could not load bookings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

  loadBookings();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  useAutoRefresh(() => setRefreshKey((k) => k + 1));

  const bookingsByDay = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    for (const booking of bookings) {
      const key = bookingDayKey(booking);
      map[key] = map[key] ? [...map[key], booking] : [booking];
    }
    return map;
  }, [bookings]);

  const { year, month } = parseDateKey(anchorDay);
  const monthStartWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const monthLength = daysInMonth(year, month);
  const monthCells: (number | null)[] = [
    ...Array(monthStartWeekday).fill(null),
    ...Array.from({ length: monthLength }, (_, index) => index + 1),
  ];

  const weekStart = addDays(anchorDay, -weekdayFor(anchorDay));
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
    // Load public holidays (external API via our /api/holidays) for the years on screen
  const neededYears = Array.from(
    new Set([year, parseDateKey(weekStart).year, parseDateKey(weekDays[6]).year])
  ).join(",");

  useEffect(() => {
    for (const y of neededYears.split(",").map(Number)) {
      if (loadedYears.current.has(y)) continue;
      loadedYears.current.add(y);
      fetch(`/api/holidays?year=${y}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data: { holidays: { date: string; name: string }[] }) => {
          setHolidays((prev) => ({
            ...prev,
            ...Object.fromEntries(data.holidays.map((h) => [h.date, h.name])),
          }));
        })
        .catch(() => loadedYears.current.delete(y)); // allow a retry later
    }
  }, [neededYears]);
  const dayBookings = [...(bookingsByDay[anchorDay] ?? [])].sort((a, b) =>
    bookingTime(a).localeCompare(bookingTime(b))
  );
  const selectedDayBookings = selectedMonthDay
    ? [...(bookingsByDay[selectedMonthDay] ?? [])].sort((a, b) =>
        bookingTime(a).localeCompare(bookingTime(b))
      )
    : [];

  function navigate(direction: number) {
    setAnchorDay((current) =>
      view === "MONTH"
        ? addMonths(current, direction)
        : addDays(current, view === "WEEK" ? direction * 7 : direction)
    );
    setSelectedMonthDay(null);
  }

  function goToToday() {
    setAnchorDay(todayKey());
    setSelectedMonthDay(null);
  }

  function showDayBookings(key: string) {
    const dayBookingsForKey = [...(bookingsByDay[key] ?? [])].sort((a, b) =>
      bookingTime(a).localeCompare(bookingTime(b))
    );

    return (
      <div className="mt-8">
        {holidays[key] && (
          <p className="mt-1 text-sm text-red-700">Public holiday: {holidays[key]}</p>
        )}
        {!loading && !loadError && dayBookingsForKey.length === 0 && (
          <p className="mt-2 text-sm text-slate">Nothing booked this day.</p>
        )}
        <div className="mt-3 space-y-2">
          {dayBookingsForKey.map((booking) => (
            <button
              key={booking.id}
              type="button"
              onClick={() => setSelectedBooking(booking)}
              className={`block w-full rounded-sm border p-3 text-left text-sm ${bookingStyle(booking)}`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="font-medium">{bookingTime(booking)} · {booking.service.name}</span>
                <span>{booking.status}</span>
              </span>
              <span className="mt-1 block">
                {booking.customer.name} · {booking.customer.email}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  function showWeekView() {
    return (
      <div className="mt-6 overflow-auto rounded-sm border border-ink/15 bg-white">
        <div className="min-w-[900px]">
          <div className="sticky top-0 z-10 grid grid-cols-[64px_repeat(7,minmax(110px,1fr))] border-b border-ink/15 bg-paper text-center text-xs text-slate">
            <div className="p-2">Time</div>
            {weekDays.map((key, index) => (
              <div key={key} className="border-l border-ink/10 p-2">
                <div>{WEEKDAY_SHORT_NAMES[index]}</div>
                {holidays[key] && (
                  <div className="mt-1 truncate text-[10px] text-red-700" title={holidays[key]}>
                    {holidays[key]}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {Array.from({ length: 24 }, (_, hour) => {
              const hourText = String(hour).padStart(2, "0");
              return (
                <div
                  key={hour}
                  className="grid min-h-14 grid-cols-[64px_repeat(7,minmax(110px,1fr))] border-b border-ink/10 last:border-0"
                >
                  <div className="px-2 py-2 text-right text-xs text-slate">{hourText}:00</div>
                  {weekDays.map((key) => {
                    const hourBookings = (bookingsByDay[key] ?? [])
                      .filter((booking) => booking.time.slice(11, 13) === hourText)
                      .sort((a, b) => bookingTime(a).localeCompare(bookingTime(b)));
                    return (
                      <div
                        key={key}
                        className={`space-y-1 border-l border-ink/10 p-1 ${holidays[key] ? "bg-red-50/60" : ""}`}
                      >
                        {hourBookings.map((booking) => (
                          <button
                            key={booking.id}
                            type="button"
                            onClick={() => setSelectedBooking(booking)}
                            className={`block w-full truncate rounded-sm border px-1.5 py-1 text-left text-[11px] ${bookingStyle(booking)}`}
                            title={`${bookingTime(booking)} · ${booking.service.name} · ${booking.status}`}
                          >
                            {bookingTime(booking)} {booking.service.name}
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const heading =
    view === "MONTH"
      ? formatMonthYear(anchorDay)
      : view === "WEEK"
        ? `${formatShortDate(weekStart)} – ${formatShortDate(weekDays[6])}`
        : formatLongDate(anchorDay);
  const activePeriodBookings =
    view === "MONTH"
      ? bookings.filter((booking) => bookingDayKey(booking).slice(0, 7) === anchorDay.slice(0, 7))
      : view === "WEEK"
        ? weekDays.flatMap((key) => bookingsByDay[key] ?? [])
        : dayBookings;

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-serif text-3xl text-ink">Calendar</h1>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button type="button" onClick={goToToday} className="text-forest hover:underline">
            Today
          </button>
          <button type="button" onClick={() => navigate(-1)} className="text-slate hover:text-ink">
            ← Prev
          </button>
          <span className="min-w-40 text-center text-ink">{heading}</span>
          <button type="button" onClick={() => navigate(1)} className="text-slate hover:text-ink">
            Next →
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Calendar view">
        {(["MONTH", "WEEK", "DAY"] as const).map((viewOption) => (
          <button
            key={viewOption}
            type="button"
            role="tab"
            aria-selected={view === viewOption}
            onClick={() => {
              setView(viewOption);
              setSelectedMonthDay(null);
            }}
            className={`rounded-sm border px-3 py-1.5 text-sm ${
              view === viewOption
                ? "border-forest bg-forest text-paper"
                : "border-ink/15 bg-white text-slate hover:border-forest"
            }`}
          >
            {viewOption.charAt(0) + viewOption.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate" aria-label="Booking status legend">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-amber-200" />
          Pending
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-forest/40" />
          Confirmed
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-red-200" />
          Public holiday
        </span>
      </div>

      {loading && <p className="mt-6 text-sm text-slate">Loading bookings...</p>}
      {!loading && loadError && <p className="mt-6 text-sm text-stamp">{loadError}</p>}

      {view === "MONTH" && (
        <>
          <div className="mt-6 grid grid-cols-7 gap-2 text-center text-xs text-slate">
            {WEEKDAY_SHORT_NAMES.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-2">
            {monthCells.map((day, index) => {
              if (day === null) return <div key={`empty-${index}`} />;
              const key = formatDateKey(year, month, day);
              const dayBookingsForKey = bookingsByDay[key] ?? [];
                            const isSelected = selectedMonthDay === key;
              const holidayName = holidays[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedMonthDay(isSelected ? null : key)}
                  className={`aspect-square rounded-sm border p-1 text-left text-xs ${
                    isSelected
                      ? "border-forest bg-forest text-paper"
                      : holidayName
                        ? "border-red-200 bg-red-50 text-ink hover:border-forest"
                        : "border-ink/15 bg-white text-ink hover:border-forest"
                  }`}
                >
                  <div>{day}</div>
                  {holidayName && (
                    <div
                      title={holidayName}
                      className={`truncate text-[10px] ${isSelected ? "text-paper" : "text-red-700"}`}
                    >
                      {holidayName}
                    </div>
                  )}
                  {dayBookingsForKey.length > 0 && (
                    <div className={`mt-1 text-[10px] ${isSelected ? "text-paper" : "text-forest"}`}>
                      {dayBookingsForKey.length} booking{dayBookingsForKey.length === 1 ? "" : "s"}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          {!loading && !loadError && activePeriodBookings.length === 0 && (
            <p className="mt-4 text-sm text-slate">No bookings this month.</p>
          )}
          {selectedMonthDay && showDayBookings(selectedMonthDay)}
        </>
      )}

      {view === "WEEK" && (
        <>
          {showWeekView()}
          {!loading && !loadError && activePeriodBookings.length === 0 && (
            <p className="mt-4 text-sm text-slate">No bookings this week.</p>
          )}
        </>
      )}

            {view === "DAY" && (
        <>
          {holidays[anchorDay] && (
            <p className="mt-6 text-sm text-red-700">Public holiday: {holidays[anchorDay]}</p>
          )}
          {!loading && !loadError && dayBookings.length === 0 && (
            <p className="mt-6 text-sm text-slate">No bookings on this day.</p>
          )}
          <div className="mt-4 space-y-2">
            {dayBookings.map((booking) => (
              <button
                key={booking.id}
                type="button"
                onClick={() => setSelectedBooking(booking)}
                className={`block w-full rounded-sm border p-3 text-left text-sm ${bookingStyle(booking)}`}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-medium">
                    {bookingTime(booking)} · {booking.service.name}
                    {booking.service.durationHours != null &&
                      ` · ${booking.service.durationHours} hour${booking.service.durationHours === 1 ? "" : "s"}`}
                  </span>
                  <span>{booking.status}</span>
                </span>
                <span className="mt-1 block">
                  {booking.customer.name} · {booking.customer.email}
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setSelectedBooking(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-details-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-sm border border-ink/15 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="booking-details-title" className="font-serif text-2xl text-ink">
                Booking details
              </h2>
              <button
                type="button"
                aria-label="Close booking details"
                onClick={() => setSelectedBooking(null)}
                className="text-sm text-slate hover:text-ink"
              >
                Close
              </button>
            </div>
            <dl className="mt-5 space-y-3 text-sm">
              <div>
                <dt className="text-slate">Customer</dt>
                <dd className="text-ink">{selectedBooking.customer.name}</dd>
              </div>
              <div>
                <dt className="text-slate">Email</dt>
                <dd className="text-ink">{selectedBooking.customer.email}</dd>
              </div>
              <div>
                <dt className="text-slate">Service</dt>
                <dd className="text-ink">{selectedBooking.service.name}</dd>
              </div>
              <div>
                <dt className="text-slate">Date and time</dt>
                <dd className="text-ink">
                  {formatLongDate(bookingDayKey(selectedBooking))} · {bookingTime(selectedBooking)}
                </dd>
              </div>
              <div>
                <dt className="text-slate">Duration</dt>
                <dd className="text-ink">
                  {selectedBooking.service.durationHours != null
                    ? `${selectedBooking.service.durationHours} hour${selectedBooking.service.durationHours === 1 ? "" : "s"}`
                    : "Not available"}
                </dd>
              </div>
              <div>
                <dt className="text-slate">Notes</dt>
                <dd className="whitespace-pre-wrap text-ink">
                  {selectedBooking.notes || "No notes provided."}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      )}
    </main>
  );
}
