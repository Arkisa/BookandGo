"use client";

import { useEffect, useState } from "react";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  isVisible: boolean;
};

export default function ManageServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function refresh() {
    const res = await fetch("/api/services?mine=true");
    const all: Service[] = await res.json();
    setServices(all);
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description, price: parseFloat(price) }),
    });
    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Could not create service.");
      return;
    }
    setName("");
    setDescription("");
    setPrice("");
    refresh();
  }

  async function toggleVisibility(id: string) {
    await fetch(`/api/services/${id}/visibility`, { method: "PATCH" });
    refresh();
  }

  async function remove(id: string) {
    if (!confirm("Delete this service?")) return;
    await fetch(`/api/services/${id}`, { method: "DELETE" });
    refresh();
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">My services</h1>

      <form onSubmit={handleCreate} className="mt-8 space-y-3 rounded-sm border border-ink/15 bg-white p-5">
        <h2 className="font-serif text-lg text-ink">Add a service</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Service name"
          required
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          rows={2}
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Price"
          type="number"
          step="0.01"
          min="0"
          required
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        {error && <p className="text-sm text-stamp">{error}</p>}
        <button
          type="submit"
          className="rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark"
        >
          Add service
        </button>
      </form>

      <h2 className="mt-10 font-serif text-lg text-ink">Your listed services</h2>
      {loading && <p className="mt-2 text-sm text-slate">Loading...</p>}
      <div className="mt-3 space-y-3">
        {services.map((service) => (
          <div key={service.id} className="rounded-sm border border-ink/15 bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-base text-ink">{service.name}</h3>
              <span className="text-sm text-forest">${Number(service.price).toFixed(2)}</span>
            </div>
            {service.description && (
              <p className="mt-1 text-sm text-slate">{service.description}</p>
            )}
            <div className="mt-3 flex gap-4 text-sm">
              <button onClick={() => toggleVisibility(service.id)} className="text-forest hover:underline">
                {service.isVisible ? "Hide" : "Make visible"}
              </button>
              <button onClick={() => remove(service.id)} className="text-stamp hover:underline">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
