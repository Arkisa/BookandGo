"use client";

import { useEffect, useMemo, useState } from "react";

type Booking = {
  id: string;
  status: string;
  date: string;
  time: string;
  service: { name: string };
  customer: { name: string; email: string };
};

function dateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

export default function ProviderCalendarPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/bookings")
      .then((res) => res.json())
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  const viewDate = new Date();
  viewDate.setMonth(viewDate.getMonth() + monthOffset);
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const bookingsByDay = useMemo(() => {
    const map: Record<string, Booking[]> = {};
    for (const b of bookings) {
      if (b.status === "DECLINED" || b.status === "CANCELLED") continue;
      const key = b.date.slice(0, 10);
      map[key] = map[key] ? [...map[key], b] : [b];
    }
    return map;
  }, [bookings]);

  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (Date | null)[] = [
    ...Array(startWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
  ];

  const selectedBookings = selectedDay ? bookingsByDay[selectedDay] ?? [] : [];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-ink">Calendar</h1>
        <div className="flex items-center gap-3 text-sm">
          <button onClick={() => setMonthOffset((m) => m - 1)} className="text-slate hover:text-ink">
            ← Prev
          </button>
          <span className="text-ink">
            {viewDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          </span>
          <button onClick={() => setMonthOffset((m) => m + 1)} className="text-slate hover:text-ink">
            Next →
          </button>
        </div>
      </div>

      {loading && <p className="mt-6 text-sm text-slate">Loading...</p>}

      <div className="mt-6 grid grid-cols-7 gap-2 text-center text-xs text-slate">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-2">
        {cells.map((date, i) => {
          if (!date) return <div key={i} />;
          const key = dateKey(date);
          const dayBookings = bookingsByDay[key] ?? [];
          const isSelected = selectedDay === key;
          return (
            <button
              key={key}
              onClick={() => setSelectedDay(isSelected ? null : key)}
              className={`aspect-square rounded-sm border p-1 text-left text-xs ${
                isSelected ? "border-forest bg-forest text-paper" : "border-ink/15 bg-white text-ink hover:border-forest"
              }`}
            >
              <div>{date.getDate()}</div>
              {dayBookings.length > 0 && (
                <div className={`mt-1 text-[10px] ${isSelected ? "text-paper" : "text-forest"}`}>
                  {dayBookings.length} booking{dayBookings.length > 1 ? "s" : ""}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedDay && (
        <div className="mt-8">
          <h2 className="font-serif text-lg text-ink">
            {new Date(selectedDay).toLocaleDateString(undefined, { dateStyle: "full", timeZone: "UTC" })}
          </h2>
          {selectedBookings.length === 0 && (
            <p className="mt-2 text-sm text-slate">Nothing booked this day.</p>
          )}
          <div className="mt-3 space-y-2">
            {selectedBookings.map((b) => (
              <div key={b.id} className="rounded-sm border border-ink/15 bg-white p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink">{b.service.name}</span>
                  <span className="text-slate">{b.status}</span>
                </div>
                <p className="mt-1 text-slate">
                  {b.customer.name} ·{" "}
                  {new Date(b.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}