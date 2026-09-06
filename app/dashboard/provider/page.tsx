"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Booking = { id: string; status: string };

export default function ProviderOverview() {
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/bookings")
      .then((res) => res.json())
      .then((bookings: Booking[]) =>
        setPendingCount(bookings.filter((b) => b.status === "PENDING").length)
      );
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Your schedule</h1>
      <p className="mt-2 text-slate">
        Manage your services, open time slots, and incoming requests.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Link
          href="/dashboard/provider/services"
          className="rounded-sm border border-ink/15 bg-white p-5 hover:border-forest"
        >
          <h2 className="font-serif text-lg text-ink">My services</h2>
          <p className="mt-1 text-sm text-slate">Add, price, and hide services.</p>
        </Link>
        <Link
          href="/dashboard/provider/availability"
          className="rounded-sm border border-ink/15 bg-white p-5 hover:border-forest"
        >
          <h2 className="font-serif text-lg text-ink">Availability</h2>
          <p className="mt-1 text-sm text-slate">Open new bookable time slots.</p>
        </Link>
        <Link
          href="/dashboard/provider/bookings"
          className="rounded-sm border border-ink/15 bg-white p-5 hover:border-forest"
        >
          <h2 className="font-serif text-lg text-ink">Bookings</h2>
          <p className="mt-1 text-sm text-slate">
            {pendingCount === null ? "..." : `${pendingCount} pending request(s)`}
          </p>
        </Link>
      </div>
    </main>
  );
}
