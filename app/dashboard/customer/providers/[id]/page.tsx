"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  durationHours: number;
};

type Provider = {
  id: string;
  name: string;
  businessName: string | null;
  bio: string | null;
  profileImage: string | null;
  services: Service[];
};

export default function ProviderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [sort, setSort] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    fetch(`/api/providers/${id}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          return null;
        }
        return res.json();
      })
      .then((data) => data && setProvider(data));
  }, [id]);

  const sortedServices = useMemo(() => {
    if (!provider) return [];
    return [...provider.services].sort((a, b) =>
      sort === "asc"
        ? Number(a.price) - Number(b.price)
        : Number(b.price) - Number(a.price)
    );
  }, [provider, sort]);

  if (notFound) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12 text-slate">
        Business not found.{" "}
        <Link href="/dashboard/customer" className="text-forest underline">
          Back to Services
        </Link>
      </main>
    );
  }

  if (!provider) {
    return <main className="mx-auto max-w-3xl px-6 py-12 text-slate">Loading...</main>;
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex items-center gap-5">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-ink/15 bg-paper">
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
          <h1 className="font-serif text-3xl text-ink">
            {provider.businessName || provider.name}
          </h1>
          {provider.bio && <p className="mt-1 text-slate">{provider.bio}</p>}
        </div>
      </div>

      <div className="mt-10 flex items-center justify-between gap-4">
        <h2 className="font-serif text-xl text-ink">Services</h2>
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

      {provider.services.length === 0 && (
        <p className="mt-2 text-sm text-slate">No services listed right now.</p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {sortedServices.map((service) => (
          <div
            key={service.id}
            className="flex flex-col rounded-sm border border-ink/15 bg-white p-5"
          >
            <h3 className="font-serif text-lg text-ink">{service.name}</h3>
            {service.description && (
              <p className="mt-2 text-sm text-slate">{service.description}</p>
            )}
            <p className="mt-3 text-sm font-medium text-forest">
              ${Number(service.price).toFixed(2)}
              <span className="ml-2 font-normal text-slate">
                · {service.durationHours} {service.durationHours === 1 ? "hour" : "hours"}
              </span>
            </p>
            <Link
              href={`/dashboard/customer/services/${service.id}`}
              className="mt-4 inline-block self-start rounded-sm bg-forest px-4 py-2 text-sm text-white hover:opacity-90"
            >
              Book
            </Link>
          </div>
        ))}
      </div>

      <Link
        href="/dashboard/customer"
        className="mt-10 inline-block text-sm text-forest underline"
      >
        ← Back to Services
      </Link>
    </main>
  );
}