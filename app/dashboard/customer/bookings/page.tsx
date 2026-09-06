"use client";

import { useEffect, useState } from "react";

type Booking = {
  id: string;
  status: string;
  notes: string | null;
  date: string;
  time: string;
  service: { name: string; provider: { name: string; businessName: string | null } };
};

const statusColor: Record<string, string> = {
  PENDING: "text-slate",
  CONFIRMED: "text-forest",
  DECLINED: "text-stamp",
  CANCELLED: "text-stamp",
  COMPLETED: "text-slate",
};

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/bookings")
      .then((res) => res.json())
      .then(setBookings)
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Your bookings</h1>

      {loading && <p className="mt-6 text-sm text-slate">Loading...</p>}
      {!loading && bookings.length === 0 && (
        <p className="mt-6 text-sm text-slate">You haven't booked anything yet.</p>
      )}

      <div className="mt-6 space-y-3">
        {bookings.map((b) => (
          <div key={b.id} className="rounded-sm border border-ink/15 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ink">{b.service.name}</h2>
              <span className={`text-sm font-medium ${statusColor[b.status]}`}>{b.status}</span>
            </div>
            <p className="mt-1 text-sm text-slate">
              with {b.service.provider.businessName || b.service.provider.name}
            </p>
            <p className="mt-1 text-sm text-slate">
              {new Date(b.date).toLocaleDateString(undefined, { timeZone: "UTC" })} ·{" "}
              {new Date(b.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}
            </p>
          </div>
        ))}
      </div>
    </main>
  );
}