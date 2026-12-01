"use client";

import { useEffect, useState } from "react";
import { CURRENCY } from "@/lib/constants";

type Service = {
  id: string;
  name: string;
  description: string | null;
  price: string;
  durationHours: string;
  isVisible: boolean;
};

type Message = { text: string; type: "success" | "error" };
type EditableServiceField = "name" | "description" | "price" | "durationHours";

async function getErrorMessage(res: Response, fallback: string) {
  const data = (await res.json().catch(() => null)) as { error?: unknown } | null;
  return typeof data?.error === "string" ? data.error : fallback;
}

export default function ManageServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [durationHours, setDurationHours] = useState("1");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [listError, setListError] = useState("");
  const [addMessage, setAddMessage] = useState<Message | null>(null);
  const [pageMessage, setPageMessage] = useState<Message | null>(null);
  const [rowMessages, setRowMessages] = useState<Record<string, Message>>({});

  async function refresh() {
    const res = await fetch("/api/services?mine=true");
    if (!res.ok) throw new Error(await getErrorMessage(res, "Could not load services."));

    const data = (await res.json()) as Array<{
      id: string;
      name: string;
      description: string | null;
      price: string;
      durationHours: number;
      isVisible: boolean;
    }>;
    if (!Array.isArray(data)) throw new Error("Could not load services.");

    setServices(
      data.map((service) => ({
        ...service,
        durationHours: String(service.durationHours),
      }))
    );
    setListError("");
  }

  useEffect(() => {
    refresh()
      .catch((err) => {
        setListError(err instanceof Error ? err.message : "Could not load services.");
      })
      .finally(() => setLoading(false));
  }, []);

  function updateService(id: string, field: EditableServiceField, value: string) {
    setServices((current) =>
      current.map((service) =>
        service.id === id ? { ...service, [field]: value } : service
      )
    );
    setRowMessages((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setAddMessage(null);
    setPageMessage(null);

    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          price: price === "" ? null : Number(price),
          durationHours: Number(durationHours),
        }),
      });

      if (!res.ok) {
        setAddMessage({ text: await getErrorMessage(res, "Could not create service."), type: "error" });
        return;
      }

      setName("");
      setDescription("");
      setPrice("");
      setDurationHours("1");
      try {
        await refresh();
        setAddMessage({ text: "Service added.", type: "success" });
      } catch (err) {
        setAddMessage({
          text: err instanceof Error
            ? `Service added, but the list could not be refreshed: ${err.message}`
            : "Service added, but the list could not be refreshed.",
          type: "error",
        });
      }
    } catch (err) {
      setAddMessage({
        text: err instanceof Error ? err.message : "Could not create service.",
        type: "error",
      });
    } finally {
      setBusy(false);
    }
  }

  async function saveService(service: Service) {
    setBusy(true);
    setPageMessage(null);
    setRowMessages((current) => ({ ...current, [service.id]: { text: "", type: "success" } }));

    try {
      const res = await fetch(`/api/services/${service.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: service.name,
          description: service.description ?? "",
          price: service.price === "" ? null : Number(service.price),
          durationHours: service.durationHours === "" ? null : Number(service.durationHours),
        }),
      });

      if (!res.ok) {
        const message = await getErrorMessage(res, "Could not save service.");
        setRowMessages((current) => ({
          ...current,
          [service.id]: { text: message, type: "error" },
        }));
        return;
      }

      const updated = (await res.json()) as {
        id: string;
        name: string;
        description: string | null;
        price: string;
        durationHours: number;
        isVisible: boolean;
      };
      setServices((current) =>
        current.map((item) =>
          item.id === service.id
            ? { ...updated, durationHours: String(updated.durationHours) }
            : item
        )
      );
      setRowMessages((current) => ({
        ...current,
        [service.id]: { text: "Service saved.", type: "success" },
      }));
    } catch (err) {
      setRowMessages((current) => ({
        ...current,
        [service.id]: {
          text: err instanceof Error ? err.message : "Could not save service.",
          type: "error",
        },
      }));
    } finally {
      setBusy(false);
    }
  }

  async function toggleVisibility(service: Service) {
    setBusy(true);
    setPageMessage(null);
    setRowMessages((current) => ({ ...current, [service.id]: { text: "", type: "success" } }));

    try {
      const res = await fetch(`/api/services/${service.id}/visibility`, { method: "PATCH" });
      if (!res.ok) {
        const message = await getErrorMessage(res, "Could not update visibility.");
        setRowMessages((current) => ({
          ...current,
          [service.id]: { text: message, type: "error" },
        }));
        return;
      }

      const updated = (await res.json()) as { isVisible: boolean };
      setServices((current) =>
        current.map((item) =>
          item.id === service.id ? { ...item, isVisible: updated.isVisible } : item
        )
      );
      setRowMessages((current) => ({
        ...current,
        [service.id]: {
          text: updated.isVisible ? "Service is visible to customers." : "Service is hidden from customers.",
          type: "success",
        },
      }));
    } catch (err) {
      setRowMessages((current) => ({
        ...current,
        [service.id]: {
          text: err instanceof Error ? err.message : "Could not update visibility.",
          type: "error",
        },
      }));
    } finally {
      setBusy(false);
    }
  }

  async function remove(service: Service) {
    if (!confirm("Delete this service?")) return;

    setBusy(true);
    setPageMessage(null);
    setRowMessages((current) => {
      const next = { ...current };
      delete next[service.id];
      return next;
    });

    try {
      const res = await fetch(`/api/services/${service.id}`, { method: "DELETE" });
      if (!res.ok) {
        const message = await getErrorMessage(res, "Could not delete service.");
        setRowMessages((current) => ({
          ...current,
          [service.id]: { text: message, type: "error" },
        }));
        return;
      }

      setServices((current) => current.filter((item) => item.id !== service.id));
      setPageMessage({ text: "Service deleted.", type: "success" });
    } catch (err) {
      setRowMessages((current) => ({
        ...current,
        [service.id]: {
          text: err instanceof Error ? err.message : "Could not delete service.",
          type: "error",
        },
      }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Manage Services</h1>
      <p className="mt-2 text-slate">
        These are the services customers can book from your business page.
      </p>

      {pageMessage && (
        <p
          className={`mt-4 animate-fade-in text-sm ${pageMessage.type === "error" ? "text-stamp" : "text-forest"}`}
          role={pageMessage.type === "error" ? "alert" : "status"}
        >
          {pageMessage.text}
        </p>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-lg text-ink">
          Your Services{!loading && services.length > 0 ? ` (${services.length})` : ""}
        </h2>
        {loading && <p className="mt-3 animate-pulse text-sm text-slate">Loading services...</p>}
        {listError && <p className="mt-3 text-sm text-stamp" role="alert">{listError}</p>}
        {!loading && !listError && services.length === 0 && (
          <p className="mt-3 text-sm text-slate">No services yet. Add your first service below.</p>
        )}

        <div className="mt-3 space-y-4">
          {services.map((service, i) => (
            <div
              key={service.id}
              style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
              className={`animate-fade-up rounded-sm border border-ink/15 bg-white p-5 ${
                service.isVisible ? "" : "bg-paper/60"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <input
                  aria-label={`Name for ${service.name}`}
                  value={service.name}
                  onChange={(e) => updateService(service.id, "name", e.target.value)}
                  className="w-full rounded-sm border border-transparent px-2 py-1 font-serif text-lg text-ink hover:border-ink/20"
                />
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    service.isVisible ? "bg-forest/10 text-forest" : "bg-ink/10 text-slate"
                  }`}
                >
                  {service.isVisible ? "Visible" : "Hidden"}
                </span>
              </div>

                <textarea
                aria-label={`Description for ${service.name}`}
                value={service.description ?? ""}
                onChange={(e) => updateService(service.id, "description", e.target.value)}
                placeholder="Describe what this service includes"
                rows={5}
                className="mt-2 w-full resize-none rounded-sm border border-ink/20 px-3 py-2 text-sm"
              />

              <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate">
                <label className="flex items-center gap-2">
                  Duration
                  <input
                    aria-label={`Duration in hours for ${service.name}`}
                    value={service.durationHours}
                    onChange={(e) => updateService(service.id, "durationHours", e.target.value)}
                    type="number"
                    step="1"
                    min="1"
                    max="12"
                    className="w-16 rounded-sm border border-ink/20 px-2 py-1.5 text-ink"
                  />
                  {service.durationHours === "1" ? "hour" : "hours"}
                </label>
                <label className="flex items-center gap-2">
                  Price
                  <span className="text-ink">{CURRENCY}</span>
                  <input
                    aria-label={`Price for ${service.name}`}
                    value={service.price}
                    onChange={(e) => updateService(service.id, "price", e.target.value)}
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-28 rounded-sm border border-ink/20 px-2 py-1.5 text-ink"
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4">
                <button
                  type="button"
                  onClick={() => saveService(service)}
                  disabled={busy}
                  className="rounded-sm bg-forest px-4 py-1.5 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
                >
                  Save changes
                </button>
                <button
                  type="button"
                  onClick={() => toggleVisibility(service)}
                  disabled={busy}
                  className="rounded-sm border border-ink/20 px-4 py-1.5 text-sm text-ink hover:border-forest disabled:opacity-60"
                >
                  {service.isVisible ? "Hide service" : "Make visible"}
                </button>
                <button
                  type="button"
                  onClick={() => remove(service)}
                  disabled={busy}
                  className="ml-auto text-sm text-stamp hover:underline disabled:opacity-60"
                >
                  Delete
                </button>
              </div>

              {rowMessages[service.id]?.text && (
                <p
                  key={rowMessages[service.id].text}
                  className={`mt-3 animate-fade-in text-xs ${rowMessages[service.id].type === "error" ? "text-stamp" : "text-forest"}`}
                  role={rowMessages[service.id].type === "error" ? "alert" : "status"}
                >
                  {rowMessages[service.id].text}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <form
        onSubmit={handleCreate}
        className="mt-10 space-y-3 rounded-sm border border-ink/15 bg-white p-5"
      >
        <h2 className="font-serif text-lg text-ink">Add New Service</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Service name (e.g. Haircut, PC 1, Deep tissue massage)"
          aria-label="Service name"
          required
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what this service includes (optional)"
          aria-label="Description (optional)"
          rows={3}
          className="w-full resize-none rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-sm text-slate" htmlFor="new-duration">
              Duration (hours)
            </label>
            <input
              id="new-duration"
              value={durationHours}
              onChange={(e) => setDurationHours(e.target.value)}
              type="number"
              step="1"
              min="1"
              max="12"
              required
              className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm text-slate" htmlFor="new-price">
              Price ({CURRENCY})
            </label>
            <input
              id="new-price"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              type="number"
              step="0.01"
              min="0"
              required
              className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
        {addMessage && (
          <p
            key={addMessage.text}
            className={`animate-fade-in text-sm ${addMessage.type === "error" ? "text-stamp" : "text-forest"}`}
            role={addMessage.type === "error" ? "alert" : "status"}
          >
            {addMessage.text}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
        >
          {busy && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
          )}
          {busy ? "Saving..." : "Add Service"}
        </button>
      </form>
    </main>
  );
}