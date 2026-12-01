"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Provider = {
  id: string;
  name: string;
  businessName: string | null;
  bio: string | null;
  profileImage: string | null;
};

export default function CustomerDashboard() {
  const [query, setQuery] = useState("");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/providers?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => setProviders(data))
      .catch((err) => {
        if (err.name !== "AbortError") {
          console.error("Failed to load businesses:", err);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Find a business</h1>
      <p className="mt-2 text-slate">
        Browse providers and open their page to see what they offer.
      </p>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search services..."
        className="mt-6 w-full max-w-md rounded-sm border border-ink/20 px-3 py-2 text-sm"
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {loading && <p className="animate-pulse text-sm text-slate">Loading...</p>}
        {!loading && providers.length === 0 && (
          <p className="animate-fade-in text-sm text-slate">No businesses found.</p>
        )}
        {providers.map((provider, i) => (
          <Link
            key={provider.id}
            href={`/dashboard/customer/providers/${provider.id}`}
            style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
            className="flex animate-fade-up gap-4 rounded-sm border border-ink/15 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-forest hover:shadow-[4px_4px_0_0_rgba(31,61,52,0.12)]"
          >
            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-ink/15 bg-paper">
              {provider.profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={provider.profileImage}
                  alt={provider.businessName ?? provider.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate">
                  No photo
                </div>
              )}
            </div>
            <div>
              <h2 className="font-serif text-lg text-ink">
                {provider.businessName || provider.name}
              </h2>
              {provider.bio && (
                <p className="mt-1 text-sm text-slate line-clamp-2">{provider.bio}</p>
              )}
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}