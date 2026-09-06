"use client";

import { useEffect, useState } from "react";

type Booking = {
  id: string;
  status: string;
  notes: string | null;
  date: string;
  time: string;
  service: { name: string };
  customer: { name: string; email: string };
};

export default function ProviderBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const res = await fetch("/api/bookings");
    setBookings(await res.json());
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  async function setStatus(id: string, status: "CONFIRMED" | "DECLINED") {
    await fetch(`/api/bookings/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    refresh();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Bookings</h1>

      {loading && <p className="mt-6 text-sm text-slate">Loading...</p>}
      {!loading && bookings.length === 0 && (
        <p className="mt-6 text-sm text-slate">No booking requests yet.</p>
      )}

      <div className="mt-6 space-y-3">
        {bookings.map((b) => (
          <div key={b.id} className="rounded-sm border border-ink/15 bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ink">{b.service.name}</h2>
              <span className="text-sm font-medium text-slate">{b.status}</span>
            </div>
            <p className="mt-1 text-sm text-slate">
              {b.customer.name} · {b.customer.email}
            </p>
            <p className="mt-1 text-sm text-slate">
              {new Date(b.date).toLocaleDateString(undefined, { timeZone: "UTC" })} ·{" "}
              {new Date(b.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}
            </p>
            {b.notes && <p className="mt-2 text-sm italic text-slate">"{b.notes}"</p>}

            {b.status === "PENDING" && (
              <div className="mt-3 flex gap-3 text-sm">
                <button onClick={() => setStatus(b.id, "CONFIRMED")} className="text-forest hover:underline">
                  Accept
                </button>
                <button onClick={() => setStatus(b.id, "DECLINED")} className="text-stamp hover:underline">
                  Decline
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}