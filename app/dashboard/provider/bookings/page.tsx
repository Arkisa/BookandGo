"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/Avatar";
import { useAutoRefresh } from "@/lib/useAutoRefresh";

type BookingStatus = "PENDING" | "CONFIRMED" | "DECLINED" | "CANCELLED" | "COMPLETED";
type BookingAction = Exclude<BookingStatus, "PENDING">;
type Booking = {
  id: string;
  status: BookingStatus;
  notes: string | null;
  date: string;
  time: string;
  service: { name: string; durationHours?: number | null };
  customer: { name: string; email: string; profileImage?: string | null };
};
type Filter = "ALL" | "PENDING" | "CONFIRMED" | "DONE";

const statuses: BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "DECLINED",
  "CANCELLED",
  "COMPLETED",
];

const filters: { value: Filter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "DONE", label: "Done" },
];

function isBookingStatus(value: unknown): value is BookingStatus {
  return typeof value === "string" && statuses.some((status) => status === value);
}

function getEmptyMessage(filter: Filter) {
  switch (filter) {
    case "PENDING":
      return "No pending requests.";
    case "CONFIRMED":
      return "No confirmed bookings.";
    case "DONE":
      return "No completed, declined, or cancelled bookings.";
    default:
      return "No booking requests yet.";
  }
}

export default function ProviderBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [busyBookingIds, setBusyBookingIds] = useState<Record<string, boolean>>({});
  const [bookingErrors, setBookingErrors] = useState<Record<string, string>>({});

  async function refresh() {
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
    setBookings(data);
    setLoadError("");
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        await refresh();
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Could not load bookings.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);
  
  useAutoRefresh(() => {
    refresh().catch(() => {});
  });

  async function setStatus(id: string, status: BookingAction) {
    if (status === "DECLINED" && !window.confirm("Decline this booking request?")) return;
    if (status === "CANCELLED" && !window.confirm("Cancel this confirmed booking?")) return;

    setBusyBookingIds((current) => ({ ...current, [id]: true }));
    setBookingErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });

    try {
      const res = await fetch(`/api/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json().catch(() => null)) as
        | { status?: unknown; error?: unknown }
        | null;

      if (!res.ok) {
        throw new Error(
          typeof data?.error === "string" ? data.error : "Could not update booking status."
        );
      }
      const updatedStatus = data?.status;
      if (!isBookingStatus(updatedStatus)) {
        throw new Error("The server returned an invalid booking status.");
      }

      setBookings((current) =>
        current.map((booking) =>
          booking.id === id ? { ...booking, status: updatedStatus } : booking
        )
      );
    } catch (err) {
      setBookingErrors((current) => ({
        ...current,
        [id]: err instanceof Error ? err.message : "Could not update booking status.",
      }));
    } finally {
      setBusyBookingIds((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    }
  }

  const filteredBookings = bookings
    .filter((booking) => {
      if (filter === "PENDING" || filter === "CONFIRMED") return booking.status === filter;
      if (filter === "DONE") {
        return (
          booking.status === "COMPLETED" ||
          booking.status === "DECLINED" ||
          booking.status === "CANCELLED"
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (a.status === "PENDING" && b.status !== "PENDING") return -1;
      if (a.status !== "PENDING" && b.status === "PENDING") return 1;

      const dateOrder = a.date.slice(0, 10).localeCompare(b.date.slice(0, 10));
      if (dateOrder !== 0) return dateOrder;
      return a.time.slice(11, 19).localeCompare(b.time.slice(11, 19));
    });

  function getCount(tab: Filter) {
    if (tab === "PENDING" || tab === "CONFIRMED") {
      return bookings.filter((booking) => booking.status === tab).length;
    }
    if (tab === "DONE") {
      return bookings.filter(
        (booking) =>
          booking.status === "COMPLETED" ||
          booking.status === "DECLINED" ||
          booking.status === "CANCELLED"
      ).length;
    }
    return bookings.length;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Bookings</h1>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter bookings">
        {filters.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={filter === tab.value}
            onClick={() => setFilter(tab.value)}
            className={`rounded-sm border px-3 py-1.5 text-sm ${
              filter === tab.value
                ? "border-forest bg-forest text-paper"
                : "border-ink/15 bg-white text-slate hover:border-forest"
            }`}
          >
            {tab.label} ({getCount(tab.value)})
          </button>
        ))}
      </div>

      {loading && <p className="mt-6 text-sm text-slate">Loading...</p>}
      {!loading && loadError && <p className="mt-6 text-sm text-stamp">{loadError}</p>}
      {!loading && !loadError && filteredBookings.length === 0 && (
        <p className="mt-6 text-sm text-slate">{getEmptyMessage(filter)}</p>
      )}

      <div className="mt-6 space-y-3">
        {filteredBookings.map((booking) => (
          <div key={booking.id} className="rounded-sm border border-ink/15 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-lg text-ink">{booking.service.name}</h2>
              <span className="shrink-0 text-sm font-medium text-slate">{booking.status}</span>
            </div>
            {booking.service.durationHours != null && (
              <p className="mt-1 text-sm text-slate">
                Duration: {booking.service.durationHours}{" "}
                {booking.service.durationHours === 1 ? "hour" : "hours"}
              </p>
            )}
            <div className="mt-2 flex items-center gap-2 text-sm text-slate">
              <Avatar src={booking.customer.profileImage} name={booking.customer.name} size={28} />
              <span>
                {booking.customer.name} · {booking.customer.email}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate">
              {new Date(booking.date).toLocaleDateString(undefined, { timeZone: "UTC" })} ·{" "}
              {new Date(booking.time).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                timeZone: "UTC",
              })}
            </p>
            {booking.notes && (
              <p className="mt-2 text-sm italic text-slate">"{booking.notes}"</p>
            )}

            {bookingErrors[booking.id] && (
              <p className="mt-3 text-sm text-stamp" role="alert">
                {bookingErrors[booking.id]}
              </p>
            )}

            {(booking.status === "PENDING" || booking.status === "CONFIRMED") && (
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {booking.status === "PENDING" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStatus(booking.id, "CONFIRMED")}
                      disabled={Boolean(busyBookingIds[booking.id])}
                      className="text-forest hover:underline disabled:opacity-60"
                    >
                      {busyBookingIds[booking.id] ? "Updating..." : "Confirm"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(booking.id, "DECLINED")}
                      disabled={Boolean(busyBookingIds[booking.id])}
                      className="text-stamp hover:underline disabled:opacity-60"
                    >
                      Decline
                    </button>
                  </>
                )}
                {booking.status === "CONFIRMED" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStatus(booking.id, "COMPLETED")}
                      disabled={Boolean(busyBookingIds[booking.id])}
                      className="text-forest hover:underline disabled:opacity-60"
                    >
                      {busyBookingIds[booking.id] ? "Updating..." : "Mark completed"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(booking.id, "CANCELLED")}
                      disabled={Boolean(busyBookingIds[booking.id])}
                      className="text-stamp hover:underline disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
