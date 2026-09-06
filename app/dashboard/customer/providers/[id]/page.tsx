"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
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

  if (notFound) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-12 text-slate">
        Business not found.{" "}
        <Link href="/dashboard/customer" className="text-forest underline">
          Back to search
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

      <h2 className="mt-10 font-serif text-xl text-ink">Services</h2>
      {provider.services.length === 0 && (
        <p className="mt-2 text-sm text-slate">No services listed right now.</p>
      )}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {provider.services.map((service) => (
          <Link
            key={service.id}
            href={`/dashboard/customer/services/${service.id}`}
            className="rounded-sm border border-ink/15 bg-white p-5 hover:border-forest"
          >
            <h3 className="font-serif text-lg text-ink">{service.name}</h3>
            {service.description && (
              <p className="mt-2 text-sm text-slate">{service.description}</p>
            )}
            <p className="mt-3 text-sm font-medium text-forest">
              ${Number(service.price).toFixed(2)}
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}