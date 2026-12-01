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
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`);
// Closing / end times: 01:00 up to 24:00 (end of day)
const END_HOUR_OPTIONS = [...HOUR_OPTIONS.slice(1), "24:00"];

// The API stores 24:00 as 00:00, so an end time of 00:00 means end of day
function displayEndTime(value: string) {
  const t = value.slice(11, 16);
  return t === "00:00" ? "24:00" : t;
}

function todayKey() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: process.env.NEXT_PUBLIC_APP_TIMEZONE || "Asia/Manila",
  });
}

async function getErrorMessage(res: Response, fallback: string) {
  const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
  return typeof data?.error === "string" ? data.error : fallback;
}

export default function AvailabilityPage() {
  const [hours, setHours] = useState<DayHours[]>([]);
  const [loadingHours, setLoadingHours] = useState(true);
  const [hoursLoadError, setHoursLoadError] = useState("");
  const [savingHours, setSavingHours] = useState(false);
  const [hoursError, setHoursError] = useState("");
  const [hoursSaved, setHoursSaved] = useState(false);

  const [blocked, setBlocked] = useState<BlockedTime[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(true);
  const [blockedLoadError, setBlockedLoadError] = useState("");
  const [blockDate, setBlockDate] = useState("");
  const [blockAllDay, setBlockAllDay] = useState(true);
  const [blockStart, setBlockStart] = useState("");
  const [blockEnd, setBlockEnd] = useState("");
  const [addingBlock, setAddingBlock] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [blockError, setBlockError] = useState("");
  const [blockSuccess, setBlockSuccess] = useState("");

  async function loadHours() {
    const res = await fetch("/api/provider/hours");
    if (!res.ok) throw new Error(await getErrorMessage(res, "Could not load weekly hours."));
    const data = (await res.json()) as DayHours[];
    if (!Array.isArray(data)) throw new Error("Could not load weekly hours.");
    setHours(data);
    setHoursLoadError("");
  }

  async function refreshBlocked() {
    const res = await fetch("/api/provider/blocked");
    if (!res.ok) throw new Error(await getErrorMessage(res, "Could not load blocked time."));
    const data = (await res.json()) as BlockedTime[];
    if (!Array.isArray(data)) throw new Error("Could not load blocked time.");
    setBlocked(data);
    setBlockedLoadError("");
  }

  useEffect(() => {
    loadHours()
      .catch((err) => {
        setHoursLoadError(err instanceof Error ? err.message : "Could not load weekly hours.");
      })
      .finally(() => setLoadingHours(false));
    refreshBlocked()
      .catch((err) => {
        setBlockedLoadError(err instanceof Error ? err.message : "Could not load blocked time.");
      })
      .finally(() => setLoadingBlocked(false));
  }, []);

  function updateDay(dayOfWeek: number, patch: Partial<DayHours>) {
    setHours((prev) => prev.map((day) => (day.dayOfWeek === dayOfWeek ? { ...day, ...patch } : day)));
    setHoursSaved(false);
    setHoursError("");
  }

  async function saveHours() {
    setSavingHours(true);
    setHoursError("");
    setHoursSaved(false);

    try {
      const res = await fetch("/api/provider/hours", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(hours),
      });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Could not save weekly hours."));
      setHoursSaved(true);
    } catch (err) {
      setHoursError(err instanceof Error ? err.message : "Could not save weekly hours.");
    } finally {
      setSavingHours(false);
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    setBlockError("");
    setBlockSuccess("");
    if (!blockDate) {
      setBlockError("Pick a date to block.");
      return;
    }
    if (!blockAllDay && (!blockStart || !blockEnd)) {
      setBlockError("Choose both a start and end time, or select All day.");
      return;
    }

    setAddingBlock(true);
    try {
      const res = await fetch("/api/provider/blocked", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: blockDate,
          startTime: blockAllDay ? undefined : blockStart,
          endTime: blockAllDay ? undefined : blockEnd,
        }),
      });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Could not block that time."));

      setBlockDate("");
      setBlockStart("");
      setBlockEnd("");
      setBlockAllDay(true);
      setBlockSuccess("Time blocked.");
      try {
        await refreshBlocked();
      } catch (err) {
        setBlockedLoadError(
          err instanceof Error
            ? `Time was blocked, but the list could not be refreshed: ${err.message}`
            : "Time was blocked, but the list could not be refreshed."
        );
      }
    } catch (err) {
      setBlockError(err instanceof Error ? err.message : "Could not block that time.");
    } finally {
      setAddingBlock(false);
    }
  }

  async function removeBlock(id: string) {
    if (!window.confirm("Remove this blocked time?")) return;

    setRemovingId(id);
    setBlockError("");
    setBlockSuccess("");
    try {
      const res = await fetch(`/api/provider/blocked/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await getErrorMessage(res, "Could not remove blocked time."));
      setBlocked((current) => current.filter((entry) => entry.id !== id));
      setBlockSuccess("Blocked time removed.");
    } catch (err) {
      setBlockError(err instanceof Error ? err.message : "Could not remove blocked time.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Availability</h1>
      <p className="mt-2 text-slate">
        You're open to bookings any day you set below. Block off specific times you're not available.
      </p>

      <h2 className="mt-10 font-serif text-lg text-ink">Weekly hours</h2>
      {loadingHours && <p className="mt-2 text-sm text-slate">Loading...</p>}
      {!loadingHours && hoursLoadError && (
        <p className="mt-2 text-sm text-stamp" role="alert">{hoursLoadError}</p>
      )}
      {!loadingHours && !hoursLoadError && (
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
              <select
                aria-label={`${DAY_NAMES[day.dayOfWeek]} opening time`}
                value={day.openTime}
                disabled={day.isClosed || savingHours}
                onChange={(e) => updateDay(day.dayOfWeek, { openTime: e.target.value })}
                className="rounded-sm border border-ink/20 px-2 py-1 text-sm disabled:opacity-40"
              >
                {HOUR_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
              <span className="text-sm text-slate">to</span>
              <select
                aria-label={`${DAY_NAMES[day.dayOfWeek]} closing time`}
                value={day.closeTime}
                disabled={day.isClosed || savingHours}
                onChange={(e) => updateDay(day.dayOfWeek, { closeTime: e.target.value })}
                className="rounded-sm border border-ink/20 px-2 py-1 text-sm disabled:opacity-40"
              >
                {END_HOUR_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </div>
          ))}
          {hoursError && <p className="text-sm text-stamp" role="alert">{hoursError}</p>}
          <button
            type="button"
            onClick={saveHours}
            disabled={savingHours || hours.length !== 7}
            className="mt-3 rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
          >
            {savingHours ? "Saving..." : "Save hours"}
          </button>
          {hoursSaved && <span className="ml-3 text-sm text-forest" role="status">Saved.</span>}
        </div>
      )}

      <h2 className="mt-10 font-serif text-lg text-ink">Block time off</h2>
      <form
        onSubmit={handleAddBlock}
        className="mt-3 flex flex-wrap items-end gap-3 rounded-sm border border-ink/15 bg-white p-5"
      >
        <div>
          <label className="block text-sm text-slate" htmlFor="blocked-date">Date</label>
          <input
            id="blocked-date"
            type="date"
            min={todayKey()}
            value={blockDate}
            onChange={(e) => setBlockDate(e.target.value)}
            required
            className="mt-1 rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={blockAllDay}
            disabled={addingBlock}
            onChange={(e) => setBlockAllDay(e.target.checked)}
          />
          All day
        </label>
        {!blockAllDay && (
          <>
            <div>
              <label className="block text-sm text-slate" htmlFor="blocked-start">From</label>
              <select
                id="blocked-start"
                value={blockStart}
                onChange={(e) => setBlockStart(e.target.value)}
                disabled={addingBlock}
                required
                className="mt-1 rounded-sm border border-ink/20 px-3 py-2 text-sm"
              >
                <option value="">Select time</option>
                {HOUR_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-slate" htmlFor="blocked-end">To</label>
              <select
                id="blocked-end"
                value={blockEnd}
                onChange={(e) => setBlockEnd(e.target.value)}
                disabled={addingBlock}
                required
                className="mt-1 rounded-sm border border-ink/20 px-3 py-2 text-sm"
              >
                <option value="">Select time</option>
                {END_HOUR_OPTIONS.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </div>
          </>
        )}
        <button
          type="submit"
          disabled={addingBlock}
          className="rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
        >
          {addingBlock ? "Blocking..." : "Block"}
        </button>
      </form>
      {blockError && <p className="mt-2 text-sm text-stamp" role="alert">{blockError}</p>}
      {blockSuccess && <p className="mt-2 text-sm text-forest" role="status">{blockSuccess}</p>}

      <div className="mt-4 space-y-2">
        {loadingBlocked && <p className="text-sm text-slate">Loading blocked time...</p>}
        {!loadingBlocked && blockedLoadError && (
          <p className="text-sm text-stamp" role="alert">{blockedLoadError}</p>
        )}
        {!loadingBlocked && !blockedLoadError && blocked.length === 0 && (
          <p className="text-sm text-slate">No blocked time.</p>
        )}
        {!blockedLoadError && blocked.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center justify-between gap-4 rounded-sm border border-ink/15 bg-white px-4 py-3 text-sm text-ink"
          >
            <span>
              {entry.date.slice(0, 10)}
              {entry.startTime && entry.endTime
                ? ` · ${entry.startTime.slice(11, 16)} – ${displayEndTime(entry.endTime)}`
                : " · All day"}
            </span>
            <button
              type="button"
              onClick={() => removeBlock(entry.id)}
              disabled={addingBlock || removingId !== null}
              className="shrink-0 text-stamp hover:underline disabled:opacity-60"
            >
              {removingId === entry.id ? "Removing..." : "Remove"}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
