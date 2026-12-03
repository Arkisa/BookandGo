"use client";

import { useEffect, useState } from "react";
import { useAutoRefresh } from "@/lib/useAutoRefresh";
import { CURRENCY } from "@/lib/constants";

type Booking = {
  id: string;
  status: string;
  notes: string | null;
  date: string;
  time: string;
  service: {
    name: string;
    price: string | number;
    durationHours: number;
    provider: { name: string; businessName: string | null };
  };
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

const cancelButton =
  "rounded-sm border border-stamp/40 bg-white px-3 py-1.5 text-sm text-stamp hover:border-stamp hover:-translate-y-0.5 disabled:opacity-50";

export default function CustomerBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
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

  // Ask first, then call the status API with CANCELLED
  async function cancelBooking(id: string) {
    if (!window.confirm("Cancel this booking? This can't be undone.")) return;

    setCancellingId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setActionError(data.error ?? "Couldn't cancel this booking. Please try again.");
      }
    } catch {
      setActionError("Couldn't cancel this booking. Please try again.");
    } finally {
      setCancellingId(null);
      setRefreshKey((k) => k + 1); // reload the list so the new status shows
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Your bookings</h1>

      {loading && <p className="mt-6 animate-pulse text-sm text-slate">Loading...</p>}
      {error && <p className="mt-6 animate-fade-in text-sm text-stamp">{error}</p>}
      {actionError && <p className="mt-6 animate-fade-in text-sm text-stamp">{actionError}</p>}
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
              {new Date(b.time).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
                timeZone: "UTC",
              })}
            </p>
            <p className="mt-1 text-sm text-slate">
              {b.service.durationHours} {b.service.durationHours === 1 ? "hour" : "hours"} ·{" "}
              {CURRENCY} {Number(b.service.price).toLocaleString()}
            </p>

            {(b.status === "PENDING" || b.status === "CONFIRMED" || b.status === "COMPLETED") && (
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
                {b.status === "COMPLETED" || b.status === "CONFIRMED" ? (
                  <a href={`/api/bookings/${b.id}/receipt`} className={downloadButton}>
                    Download receipt
                  </a>
                ) : null}
                {(b.status === "PENDING" || b.status === "CONFIRMED") && (
                  <button
                    type="button"
                    onClick={() => cancelBooking(b.id)}
                    disabled={cancellingId === b.id}
                    className={cancelButton}
                  >
                    {cancellingId === b.id ? "Cancelling..." : "Cancel booking"}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
