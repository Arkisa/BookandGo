"use client";

import { useEffect, useState } from "react";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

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

const downloadButton =
  "rounded-sm border border-ink/20 bg-white px-3 py-1.5 text-sm text-ink hover:border-forest hover:-translate-y-0.5";

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetch("/api/bookings")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) {
          setError(
            res.status === 401
              ? "Your session has ended or your account is deactivated."
              : "Couldn't load your bookings. Please try again."
          );
          return;
        }
        setBookings(data);
        setError("");
      })
      .catch(() => setError("Couldn't load your bookings. Please try again."))
      .finally(() => setLoading(false));
  }, [refreshKey]);

  // Auto-refresh when a provider confirms, declines, etc.
  useAutoRefresh(() => setRefreshKey((k) => k + 1));

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Your bookings</h1>

      {loading && <p className="mt-6 animate-pulse text-sm text-slate">Loading...</p>}
      {error && <p className="mt-6 animate-fade-in text-sm text-stamp">{error}</p>}
      {!loading && !error && bookings.length === 0 && (
        <p className="mt-6 animate-fade-in text-sm text-slate">You haven't booked anything yet.</p>
      )}

      <div className="mt-6 space-y-3">
        {bookings.map((b, i) => (
          <div
            key={b.id}
            style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
            className="animate-fade-up rounded-sm border border-ink/15 bg-white p-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg text-ink">{b.service.name}</h2>
              <span
                key={b.status}
                className={`animate-fade-in text-sm font-medium ${statusColor[b.status]}`}
              >
                {b.status}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate">
              with {b.service.provider.businessName || b.service.provider.name}
            </p>
            <p className="mt-1 text-sm text-slate">
              {new Date(b.date).toLocaleDateString(undefined, { timeZone: "UTC" })} ·{" "}
              {new Date(b.time).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "UTC",
              })}
            </p>

            {(b.status === "CONFIRMED" || b.status === "COMPLETED") && (
              <div className="mt-3 flex gap-2">
                {b.status === "CONFIRMED" && (
                  <a
                    href={`/api/bookings/${b.id}/google-calendar`}
                    target="_blank"
                    rel="noreferrer"
                    className={downloadButton}
                  >
                    Add to Google Calendar
                  </a>
                )}
                <a href={`/api/bookings/${b.id}/receipt`} className={downloadButton}>
                  Download receipt
                </a>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}