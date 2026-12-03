"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAutoRefresh } from "@/lib/useAutoRefresh";
import { CURRENCY } from "@/lib/constants";

type Booking = { id: string; status: string };

type Profile = {
  name: string;
  businessName: string | null;
  bio: string | null;
  profileImage: string | null;
  isListed: boolean;
};

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  durationHours: number | string;
  isVisible: boolean;
};

export default function ProviderOverview() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [sort, setSort] = useState<"asc" | "desc">("asc");
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [profileRes, servicesRes, bookingsRes] = await Promise.all([
          fetch("/api/provider/profile"),
          fetch("/api/services?mine=true"),
          fetch("/api/bookings"),
        ]);

        const profileData = await profileRes.json();
        if (!profileRes.ok) throw new Error(profileData.error ?? "Could not load your profile.");

        const servicesData = await servicesRes.json();
        if (!servicesRes.ok) throw new Error(servicesData.error ?? "Could not load your services.");

        const bookingsData = await bookingsRes.json();

        if (!active) return;
        setProfile(profileData);
        setServices(servicesData);
        if (Array.isArray(bookingsData)) {
          setPendingCount(
            (bookingsData as Booking[]).filter((b) => b.status === "PENDING").length
          );
        }
        setLoadError("");
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Could not load your profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  useAutoRefresh(() => setRefreshKey((k) => k + 1));

  const visibleServices = useMemo(() => {
    const list = services.filter((s) => s.isVisible);
    return list.sort((a, b) =>
      sort === "asc"
        ? Number(a.price) - Number(b.price)
        : Number(b.price) - Number(a.price)
    );
  }, [services, sort]);

  const hiddenCount = services.length - services.filter((s) => s.isVisible).length;

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl animate-pulse px-6 py-12 text-slate">
        Loading...
      </main>
    );
  }

  if (loadError || !profile) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12">
        <p className="animate-fade-in text-sm text-stamp">
          {loadError || "Could not load your profile."}
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-ink">Overview</h1>
          <p className="mt-1 text-sm text-slate">
            Preview of your business in the customers POV
          </p>
        </div>
        <Link
          href="/dashboard/provider/bookings"
          className="text-sm text-slate hover:text-forest"
        >
          {pendingCount !== null
            ? `${pendingCount} pending request${pendingCount === 1 ? "" : "s"}`
            : "View your bookings"}
        </Link>
      </div>

      {!profile.isListed && (
        <div className="mt-6 animate-fade-in rounded-sm border border-stamp/40 bg-white p-4 text-sm text-stamp">
          Your business is currently hidden, so customers can&apos;t see this page.
          You can turn it back on in{" "}
          <Link href="/dashboard/provider/profile" className="underline">
            Business profile
          </Link>
          .
        </div>
      )}

      <div className="mt-6 animate-fade-up rounded-sm border border-dashed border-ink/25 p-6">
        <p className="mb-6 text-xs uppercase tracking-wide text-slate">
          Customer view preview
        </p>

        <div className="flex items-center gap-5">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-ink/15 bg-paper">
            {profile.profileImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.profileImage}
                alt={profile.businessName ?? profile.name}
                className="h-full w-full animate-fade-in object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-slate">
                No photo
              </div>
            )}
          </div>
          <div>
            <h2 className="font-serif text-3xl text-ink">
              {profile.businessName || profile.name}
            </h2>
            {profile.bio ? (
              <p className="mt-1 text-slate">{profile.bio}</p>
            ) : (
              <p className="mt-1 text-sm italic text-slate">No biography yet.</p>
            )}
          </div>
        </div>

        <div className="mt-10 flex items-center justify-between gap-4">
          <h3 className="font-serif text-xl text-ink">Services</h3>
          <label className="flex items-center gap-2 text-sm text-slate">
            Sort by price:
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "asc" | "desc")}
              className="rounded-sm border border-ink/20 bg-white px-2 py-1 text-sm text-ink"
            >
              <option value="asc">Lowest to Highest</option>
              <option value="desc">Highest to Lowest</option>
            </select>
          </label>
        </div>

        {visibleServices.length === 0 && (
          <p className="mt-2 animate-fade-in text-sm text-slate">
            No services listed right now.
          </p>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {visibleServices.map((service, i) => (
            <div
              key={service.id}
              style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
              className="flex animate-fade-up flex-col rounded-sm border border-ink/15 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-forest hover:shadow-[4px_4px_0_0_rgba(31,61,52,0.12)]"
            >
              <h4 className="font-serif text-lg text-ink">{service.name}</h4>
              {service.description && (
                <p className="mt-2 text-sm text-slate">{service.description}</p>
              )}
              <p className="mt-3 text-sm font-medium text-forest">
                {CURRENCY} {Number(service.price).toFixed(2)}
                <span className="ml-2 font-normal text-slate">
                  · {service.durationHours}{" "}
                  {Number(service.durationHours) === 1 ? "hour" : "hours"}
                </span>
              </p>
              <span className="mt-4 inline-block self-start rounded-sm bg-forest px-4 py-2 text-sm text-white opacity-60">
                Book
              </span>
            </div>
          ))}
        </div>
      </div>

      {hiddenCount > 0 && (
        <p className="mt-3 animate-fade-in text-xs text-slate">
          {hiddenCount} hidden service{hiddenCount === 1 ? "" : "s"} not shown to customers.
        </p>
      )}

    </main>
  );
}