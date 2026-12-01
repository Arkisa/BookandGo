"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CURRENCY } from "@/lib/constants";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  durationHours: number;
  provider: { name: string; businessName: string | null };
};

const TZ = process.env.NEXT_PUBLIC_APP_TIMEZONE || "Asia/Manila";

// Today's date in the APP timezone (matches the server), not the browser's
function todayStr() {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
  } catch {
    return new Date().toLocaleDateString("en-CA");
  }
}

function formatHourLabel(time: string) {
  const h = Number(time.split(":")[0]);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:00 ${period}`;
}

export default function ServiceDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [service, setService] = useState<Service | null>(null);
  const [loadError, setLoadError] = useState("");
  const [date, setDate] = useState(todayStr());
  const [hours, setHours] = useState<string[]>([]);
  const [loadingHours, setLoadingHours] = useState(false);
  const [hoursError, setHoursError] = useState("");
  const [holiday, setHoliday] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedTime, setSelectedTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Load this one service
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/services/${id}`)
      .then(async (res) => {
        if (res.status === 404) throw new Error("This service isn't available anymore.");
        if (!res.ok) throw new Error("Could not load this service. Please try again.");
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setService(data);
      })
      .catch((e: Error) => {
        if (!cancelled) setLoadError(e.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Load open times (ignores out-of-order responses)
  useEffect(() => {
    if (!service || !date) return;
    let cancelled = false;
    setLoadingHours(true);
    setSelectedTime("");
    setHoursError("");

    fetch(`/api/availability?serviceId=${service.id}&date=${date}`)
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error();
        return data as string[];
      })
      .then((data) => {
        if (!cancelled) setHours(data);
      })
      .catch(() => {
        if (!cancelled) {
          setHours([]);
          setHoursError("Could not load times. Please try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingHours(false);
      });

    return () => {
      cancelled = true;
    };
  }, [service, date, refreshKey]);

  // Check if the picked date is a public holiday
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    fetch(`/api/holidays?date=${date}`)
      .then((res) => (res.ok ? res.json() : { holiday: null }))
      .then((data) => {
        if (!cancelled) setHoliday(data.holiday ?? null);
      })
      .catch(() => {
        if (!cancelled) setHoliday(null);
      });
    return () => {
      cancelled = true;
    };
  }, [date]);

  async function handleBook() {
    setError("");
    if (!selectedTime) {
      setError("Pick a time first.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceId: id, date, time: selectedTime, notes }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not book that time.");
        // Slot list is stale after a conflict, so reload it
        if (res.status === 409) setRefreshKey((k) => k + 1);
        return;
      }
      router.push("/dashboard/customer/bookings");
    } catch {
      setError("Network problem. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return <main className="mx-auto max-w-3xl animate-fade-in px-6 py-12 text-stamp">{loadError}</main>;
  }
  if (!service) {
    return <main className="mx-auto max-w-3xl animate-pulse px-6 py-12 text-slate">Loading...</main>;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">{service.name}</h1>
      <p className="mt-1 text-sm text-slate">
        by {service.provider.businessName || service.provider.name}
      </p>
      {service.description && <p className="mt-4 text-slate">{service.description}</p>}
      <p className="mt-4 text-lg font-medium text-forest">
        {CURRENCY} {Number(service.price).toFixed(2)}
        <span className="ml-2 text-sm font-normal text-slate">
          · {service.durationHours} {service.durationHours === 1 ? "hour" : "hours"}
        </span>
      </p>

      <h2 className="mt-10 font-serif text-xl text-ink">Pick a time</h2>
      <input
        type="date"
        value={date}
        min={todayStr()}
        onChange={(e) => setDate(e.target.value)}
        className="mt-3 rounded-sm border border-ink/20 px-3 py-2 text-sm"
      />

      {loadingHours && <p className="mt-3 animate-pulse text-sm text-slate">Loading times...</p>}
      {hoursError && <p className="mt-3 animate-fade-in text-sm text-stamp">{hoursError}</p>}
      {holiday && (
        <p className="mt-3 animate-fade-in text-sm text-stamp">
          {holiday} is a public holiday, so booking is closed on this date.
        </p>
      )}
      {!loadingHours && !hoursError && !holiday && hours.length === 0 && (
        <p className="mt-3 animate-fade-in text-sm text-slate">No open times this day. Try another date.</p>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        {hours.map((time, i) => (
          <button
            key={time}
            onClick={() => setSelectedTime(time)}
            style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
            className={`animate-fade-up rounded-sm border px-3 py-2 text-sm ${
              selectedTime === time
                ? "scale-[1.03] border-forest bg-forest text-paper"
                : "border-ink/20 text-ink hover:border-forest"
            }`}
          >
            {formatHourLabel(time)}
          </button>
        ))}
      </div>

      <label className="mt-6 block text-sm text-slate" htmlFor="notes">
        Notes for the provider (optional)
      </label>
      <textarea
        id="notes"
        value={notes}
        maxLength={500}
        onChange={(e) => setNotes(e.target.value)}
        className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        rows={3}
      />
      <p className="text-right text-xs text-slate">{notes.length}/500</p>

      {error && (
        <p key={error} className="mt-3 animate-shake text-sm text-stamp">
          {error}
        </p>
      )}

      <button
        onClick={handleBook}
        disabled={submitting}
        className="mt-6 inline-flex items-center gap-2 rounded-sm bg-forest px-5 py-2.5 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
      >
        {submitting && (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
        )}
        {submitting ? "Booking..." : "Request booking"}
      </button>
    </main>
  );
}