"use client";

import { useEffect, useState } from "react";

export function SharedResourceToggle() {
  const [value, setValue] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/provider/settings")
      .then((res) => res.json())
      .then((d) => setValue(Boolean(d.singleBookingAtATime)))
      .catch(() => setError("Could not load this setting."));
  }, []);

  async function change(next: boolean) {
    setSaving(true);
    setError("");
    const res = await fetch("/api/provider/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ singleBookingAtATime: next }),
    });
    setSaving(false);
    if (!res.ok) {
      setError("Could not save. Please try again.");
      return;
    }
    setValue(next);
  }

  if (value === null) return error ? <p className="text-sm text-stamp">{error}</p> : null;

  return (
    <label className="flex items-start gap-3 text-sm text-ink">
      <input
        type="checkbox"
        className="mt-1"
        checked={value}
        disabled={saving}
        onChange={(e) => change(e.target.checked)}
      />
      <span>
        Only one booking at a time across all my services
        <span className="block text-slate">
          Turn this on if you have one barber, room or stylist. Leave it off if each service
          is a separate seat or machine (PC 1, PC 2).
        </span>
        {error && <span className="block text-stamp">{error}</span>}
      </span>
    </label>
  );
}