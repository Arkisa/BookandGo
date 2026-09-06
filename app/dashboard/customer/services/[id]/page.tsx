"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  providerId: string;
  provider: { name: string; businessName: string | null };
};

function todayStr() {
  return new Date().toISOString().slice(0, 10);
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
  const [date, setDate] = useState(todayStr());
  const [hours, setHours] = useState<string[]>([]);
  const [loadingHours, setLoadingHours] = useState(false);
  const [selectedTime, setSelectedTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/services?q=`)
      .then((res) => res.json())
      .then((all: Service[]) => setService(all.find((s) => s.id === id) ?? null));
  }, [id]);

  useEffect(() => {
    if (!service || !date) return;
    setLoadingHours(true);
    setSelectedTime("");
    fetch(`/api/availability?providerId=${service.providerId}&date=${date}`)
      .then((res) => res.json())
      .then(setHours)
      .finally(() => setLoadingHours(false));
  }, [service, date]);

  async function handleBook() {
    setError("");
    if (!selectedTime) {
      setError("Pick a time first.");
      return;
    }
    setSubmitting(true);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: id, date, time: selectedTime, notes }),
    });
    setSubmitting(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Could not book that time.");
      return;
    }
    router.push("/dashboard/customer/bookings");
  }

  if (!service) return <main className="mx-auto max-w-3xl px-6 py-12 text-slate">Loading...</main>;

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">{service.name}</h1>
      <p className="mt-1 text-sm text-slate">
        by {service.provider.businessName || service.provider.name}
      </p>
      {service.description && <p className="mt-4 text-slate">{service.description}</p>}
      <p className="mt-4 text-lg font-medium text-forest">${Number(service.price).toFixed(2)}</p>

      <h2 className="mt-10 font-serif text-xl text-ink">Pick a time</h2>
      <input
        type="date"
        value={date}
        min={todayStr()}
        onChange={(e) => setDate(e.target.value)}
        className="mt-3 rounded-sm border border-ink/20 px-3 py-2 text-sm"
      />

      {loadingHours && <p className="mt-3 text-sm text-slate">Loading times...</p>}
      {!loadingHours && hours.length === 0 && (
        <p className="mt-3 text-sm text-slate">No open times this day. Try another date.</p>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-4">
        {hours.map((time) => (
          <button
            key={time}
            onClick={() => setSelectedTime(time)}
            className={`rounded-sm border px-3 py-2 text-sm ${
              selectedTime === time
                ? "border-forest bg-forest text-paper"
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
        onChange={(e) => setNotes(e.target.value)}
        className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        rows={3}
      />

      {error && <p className="mt-3 text-sm text-stamp">{error}</p>}

      <button
        onClick={handleBook}
        disabled={submitting}
        className="mt-6 rounded-sm bg-forest px-5 py-2.5 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
      >
        {submitting ? "Booking..." : "Request booking"}
      </button>
    </main>
  );
}