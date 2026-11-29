"use client";

import { useEffect, useState } from "react";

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
          [service.id]: {
            text: message,
            type: "error",
          },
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
          text: updated.isVisible ? "Service is visible." : "Service is hidden.",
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
          [service.id]: {
            text: message,
            type: "error",
          },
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
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Manage Service Prices</h1>

      {pageMessage && (
        <p
          className={`mt-4 text-sm ${pageMessage.type === "error" ? "text-stamp" : "text-forest"}`}
          role={pageMessage.type === "error" ? "alert" : "status"}
        >
          {pageMessage.text}
        </p>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-lg text-ink">Your Service Prices</h2>
        {loading && <p className="mt-3 text-sm text-slate">Loading services...</p>}
        {listError && <p className="mt-3 text-sm text-stamp" role="alert">{listError}</p>}
        {!loading && !listError && services.length === 0 && (
          <p className="mt-3 text-sm text-slate">No services yet. Add your first price below.</p>
        )}

        {!loading && services.length > 0 && (
          <div className="mt-3 overflow-x-auto rounded-sm border border-ink/15 bg-white">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-ink/15 text-slate">
                <tr>
                  <th className="px-3 py-3 font-medium">Title</th>
                  <th className="px-3 py-3 font-medium">Price</th>
                  <th className="px-3 py-3 font-medium">Description</th>
                  <th className="px-3 py-3 font-medium">Duration (hours)</th>
                  <th className="px-3 py-3 font-medium">Visible</th>
                  <th className="px-3 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {services.map((service) => (
                  <tr key={service.id} className="border-b border-ink/10 last:border-0">
                    <td className="px-3 py-3">
                      <input
                        aria-label={`Title for ${service.name}`}
                        value={service.name}
                        onChange={(e) => updateService(service.id, "name", e.target.value)}
                        className="w-36 rounded-sm border border-ink/20 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        aria-label={`Price for ${service.name}`}
                        value={service.price}
                        onChange={(e) => updateService(service.id, "price", e.target.value)}
                        type="number"
                        step="0.01"
                        min="0"
                        className="w-24 rounded-sm border border-ink/20 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        aria-label={`Description for ${service.name}`}
                        value={service.description ?? ""}
                        onChange={(e) => updateService(service.id, "description", e.target.value)}
                        className="w-48 rounded-sm border border-ink/20 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        aria-label={`Duration in hours for ${service.name}`}
                        value={service.durationHours}
                        onChange={(e) => updateService(service.id, "durationHours", e.target.value)}
                        type="number"
                        step="1"
                        min="1"
                        max="12"
                        className="w-20 rounded-sm border border-ink/20 px-2 py-1.5"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        onClick={() => toggleVisibility(service)}
                        disabled={busy}
                        className="text-forest hover:underline disabled:opacity-60"
                      >
                        {service.isVisible ? "Hide" : "Make visible"}
                      </button>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => saveService(service)}
                          disabled={busy}
                          className="text-forest hover:underline disabled:opacity-60"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(service)}
                          disabled={busy}
                          className="text-stamp hover:underline disabled:opacity-60"
                        >
                          Delete
                        </button>
                      </div>
                      {rowMessages[service.id]?.text && (
                        <p
                          className={`mt-2 text-xs ${rowMessages[service.id].type === "error" ? "text-stamp" : "text-forest"}`}
                          role={rowMessages[service.id].type === "error" ? "alert" : "status"}
                        >
                          {rowMessages[service.id].text}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <form
        onSubmit={handleCreate}
        className="mt-10 space-y-3 rounded-sm border border-ink/15 bg-white p-5"
      >
        <h2 className="font-serif text-lg text-ink">Add New Price</h2>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Title"
          aria-label="Title"
          required
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        <input
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Price"
          aria-label="Price"
          type="number"
          step="0.01"
          min="0"
          required
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
          aria-label="Description (optional)"
          rows={2}
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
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
          className="w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
        />
        {addMessage && (
          <p
            className={`text-sm ${addMessage.type === "error" ? "text-stamp" : "text-forest"}`}
            role={addMessage.type === "error" ? "alert" : "status"}
          >
            {addMessage.text}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
        >
          {busy ? "Saving..." : "Add Price"}
        </button>
      </form>
    </main>
  );
}
