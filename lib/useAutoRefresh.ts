"use client";

import { useEffect, useRef } from "react";

// Polls /api/bookings/changes and calls onChange() when the user's bookings changed.
export function useAutoRefresh(onChange: () => void, intervalMs = 5000) {
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  });

  useEffect(() => {
    let lastStamp: string | null = null;
    let stopped = false;

    async function check() {
      if (document.hidden) return; // don't poll in background tabs
      try {
        const res = await fetch("/api/bookings/changes", { cache: "no-store" });
        if (!res.ok) return;
        const { stamp } = (await res.json()) as { stamp: string };
        if (stopped) return;
        if (lastStamp !== null && stamp !== lastStamp) callback.current();
        lastStamp = stamp;
      } catch {
        // ignore network blips, we'll try again next tick
      }
    }

    check(); // sets the baseline
    const timer = setInterval(check, intervalMs);
    const onVisible = () => {
      if (!document.hidden) check();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [intervalMs]);
}