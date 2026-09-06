"use client";

import { useEffect, useState } from "react";

type DayHours = {
  dayOfWeek: number;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
};

type BlockedTime = {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
};

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function AvailabilityPage() {
  const [hours, setHours] = useState<DayHours[]>([]);
  const [loadingHours, setLoadingHours] = useState(true);
  const [savingHours, setSavingHours] = useState(false);
  const [hoursSaved, setHoursSaved] = useState(false);

  const [blocked, setBlocked] = useState<BlockedTime[]>([]);
  const [blockDate, setBlockDate] = useState("");
  const [blockAllDay, setBlockAllDay] = useState(true);
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [blockError, setBlockError] = useState("");

  useEffect(() => {
    fetch("/api/provider/hours")
      .then((res) => res.json())
      .then(setHours)
      .finally(() => setLoadingHours(false));
    refreshBlocked();
  }, []);

  async function refreshBlocked() {
    const res = await fetch("/api/provider/blocked");
    setBlocked(await res.json());
  }

  function updateDay(dayOfWeek: number, patch: Partial<DayHours>) {
    setHours((prev) => prev.map((d) => (d.dayOfWeek === dayOfWeek ? { ...d, ...patch } : d)));
  }

  async function saveHours() {
    setSavingHours(true);
    setHoursSaved(false);
    await fetch("/api/provider/hours", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(hours),
    });
    setSavingHours(false);
    setHoursSaved(true);
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setBlockError("");
    if (!blockDate) {
      setBlockError("Pick a date to block.");
      return;
    }
    if (!blockAllDay && (!blockStart || !blockEnd)) {
      setBlockError("Fill in a start and end time, or choose 'All day'.");
      return;
    }

    const res = await fetch("/api/provider/blocked", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: blockDate,
        startTime: blockAllDay ? undefined : blockStart,
        endTime: blockAllDay ? undefined : blockEnd,
      }),
    });

    if (!res.ok) {
      const data = await res.json();
      setBlockError(data.error ?? "Could not block that time.");
      return;
    }

    setBlockDate("");
    setBlockStart("");
    setBlockEnd("");
    setBlockAllDay(true);
    refreshBlocked();
  }

  async function removeBlock(id: string) {
    await fetch(`/api/provider/blocked/${id}`, { method: "DELETE" });
    refreshBlocked();
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Availability</h1>
      <p className="mt-2 text-slate">
        You're open to bookings any day you set below. Block off specific times you're not available.
      </p>

      <h2 className="mt-10 font-serif text-lg text-ink">Weekly hours</h2>
      {loadingHours && <p className="mt-2 text-sm text-slate">Loading...</p>}
      {!loadingHours && (
        <div className="mt-3 space-y-2 rounded-sm border border-ink/15 bg-white p-5">
          {hours.map((day) => (
            <div
              key={day.dayOfWeek}
              className="flex flex-wrap items-center gap-3 border-b border-ink/10 pb-2 last:border-0 last:pb-0"
            >
              <label className="flex w-32 items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={!day.isClosed}
                  onChange={(e) => updateDay(day.dayOfWeek, { isClosed: !e.target.checked })}
                />
                {DAY_NAMES[day.dayOfWeek]}
              </label>
              <input
                type="time"
                value={day.openTime}
                disabled={day.isClosed}
                onChange={(e) => updateDay(day.dayOfWeek, { openTime: e.target.value })}
                className="rounded-sm border border-ink/20 px-2 py-1 text-sm disabled:opacity-40"
              />
              <span className="text-sm text-slate">to</span>
              <input
                type="time"
                value={day.closeTime}
                disabled={day.isClosed}
                onChange={(e) => updateDay(day.dayOfWeek, { closeTime: e.target.value })}
                className="rounded-sm border border-ink/20 px-2 py-1 text-sm disabled:opacity-40"
              />
            </div>
          ))}
          <button
            onClick={saveHours}
            disabled={savingHours}
            className="mt-3 rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
          >
            {savingHours ? "Saving..." : "Save hours"}
          </button>
          {hoursSaved && <span className="ml-3 text-sm text-forest">Saved.</span>}
        </div>
      )}

      <h2 className="mt-10 font-serif text-lg text-ink">Block time off</h2>
      <form
        onSubmit={handleAddBlock}
        className="mt-3 flex flex-wrap items-end gap-3 rounded-sm border border-ink/15 bg-white p-5"
      >
        <div>
          <label className="block text-sm text-slate">Date</label>
          <input
            type="date"
            value={blockDate}
            onChange={(e) => setBlockDate(e.target.value)}
            className="mt-1 rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={blockAllDay} onChange={(e) => setBlockAllDay(e.target.checked)} />
          All day
        </label>
        {!blockAllDay && (
          <>
            <div>
              <label className="block text-sm text-slate">From</label>
              <input
                type="time"
                value={blockStart}
                onChange={(e) => setBlockStart(e.target.value)}
                className="mt-1 rounded-sm border border-ink/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-slate">To</label>
              <input
                type="time"
                value={blockEnd}
                onChange={(e) => setBlockEnd(e.target.value)}
                className="mt-1 rounded-sm border border-ink/20 px-3 py-2 text-sm"
              />
            </div>
          </>
        )}
        <button type="submit" className="rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark">
          Block
        </button>
      </form>
      {blockError && <p className="mt-2 text-sm text-stamp">{blockError}</p>}

      <div className="mt-4 space-y-2">
        {blocked.length === 0 && <p className="text-sm text-slate">No blocked time.</p>}
        {blocked.map((b) => (
          <div
            key={b.id}
            className="flex items-center justify-between rounded-sm border border-ink/15 bg-white px-4 py-3 text-sm text-ink"
          >
            <span>
              {new Date(b.date).toLocaleDateString(undefined, { timeZone: "UTC" })}
              {b.startTime && b.endTime ? (
                <>
                  {" · "}
                  {new Date(b.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}
                  {" – "}
                  {new Date(b.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })}
                </>
              ) : (
                " · All day"
              )}
            </span>
            <button onClick={() => removeBlock(b.id)} className="text-stamp hover:underline">
              Remove
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}