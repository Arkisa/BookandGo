"use client";

import { useEffect, useState } from "react";

type User = {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  age: number | null;
  role: string;
  status: string;
  createdAt: string;
};

type Stats = {
  activeUsers: number;
  inactiveUsers: number;
  visibleServices: number;
  hiddenServices: number;
};

type ProviderService = {
  id: string;
  businessName: string | null;
  email: string;
  bio: string | null;
  isListed: boolean;
};

export default function AdminDashboard() {
  const [adminName, setAdminName] = useState("Admin");
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [services, setServices] = useState<ProviderService[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function refreshStats() {
    const res = await fetch("/api/admin/stats");
    if (!res.ok) throw new Error("Could not load stats.");
    setStats(await res.json());
  }

  async function refreshUsers() {
    const res = await fetch("/api/admin/users");
    if (!res.ok) throw new Error("Could not load users.");
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("Could not load users.");
    setUsers(data);
  }

  async function refreshServices() {
    const res = await fetch("/api/admin/services");
    if (!res.ok) throw new Error("Could not load services.");
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("Could not load services.");
    setServices(data);
  }

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/session").then((res) => res.json()),
      refreshStats(),
      refreshUsers(),
      refreshServices(),
    ])
      .then(([session]) => setAdminName(session?.user?.name || "Admin"))
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not load dashboard."))
      .finally(() => setLoading(false));
  }, []);

  async function setUserStatus(user: User, status: "ACTIVE" | "DEACTIVATED") {
    if (updatingId || status === user.status) return;
    if (status === "DEACTIVATED" && !window.confirm(`Deactivate ${user.firstName} ${user.lastName}?`)) return;

    setError("");
    setUpdatingId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${user.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not update user status.");
      await Promise.all([refreshUsers(), refreshStats()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update user status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Welcome, {adminName}!</h1>
      <p className="mt-2 text-slate">Manage users and review the businesses on your platform.</p>

      {loading && <p className="mt-6 animate-pulse text-sm text-slate">Loading dashboard...</p>}
      {error && (
        <p className="mt-6 rounded-sm border border-stamp/20 bg-white px-4 py-3 text-sm text-stamp">{error}</p>
      )}

      {stats && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard title="Users" value={stats.activeUsers} label="Active Users" />
          <StatsCard title="Inactive Users" value={stats.inactiveUsers} label="Inactive" />
          <StatsCard title="Active Services" value={stats.visibleServices} label="Visible" />
          <StatsCard title="Hidden Services" value={stats.hiddenServices} label="Hidden" />
        </div>
      )}

      <section className="mt-10 animate-fade-up">
        <h2 className="font-serif text-2xl text-ink">User List</h2>
        <div className="mt-4 overflow-x-auto rounded-sm border border-ink/15 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 bg-paper/40 text-slate">
              <tr>
                <th className="px-4 py-3 font-normal">Firstname</th>
                <th className="px-4 py-3 font-normal">Lastname</th>
                <th className="px-4 py-3 font-normal">Email</th>
                <th className="px-4 py-3 font-normal">Age</th>
                <th className="px-4 py-3 font-normal">Role</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 font-normal">Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-ink/5 last:border-0 hover:bg-paper/30">
                  <td className="px-4 py-3 text-ink">{user.firstName}</td>
                  <td className="px-4 py-3 text-ink">{user.lastName}</td>
                  <td className="px-4 py-3 text-slate">{user.email}</td>
                  <td className="px-4 py-3 text-slate">{user.age ?? "—"}</td>
                  <td className="px-4 py-3 text-slate">{user.role}</td>
                  <td className="px-4 py-3">
                    <span className={user.status === "DEACTIVATED" ? "rounded-full bg-stamp/10 px-2 py-1 text-xs text-stamp" : "rounded-full bg-forest/10 px-2 py-1 text-xs text-forest"}>{user.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    {user.role !== "ADMIN" && (
                      <div className="flex gap-3">
                        <button
                          type="button"
                          disabled={updatingId !== null || user.status === "ACTIVE"}
                          onClick={() => setUserStatus(user, "ACTIVE")}
                          className="rounded-sm border border-forest/20 px-2.5 py-1.5 text-xs text-forest hover:border-forest hover:bg-forest/5 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Activate
                        </button>
                        <button
                          type="button"
                          disabled={updatingId !== null || user.status === "DEACTIVATED"}
                          onClick={() => setUserStatus(user, "DEACTIVATED")}
                          className="rounded-sm border border-stamp/20 px-2.5 py-1.5 text-xs text-stamp hover:border-stamp hover:bg-stamp/5 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Deactivate
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 animate-fade-up">
        <h2 className="font-serif text-2xl text-ink">Services List</h2>
        <div className="mt-4 overflow-x-auto rounded-sm border border-ink/15 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-ink/10 bg-paper/40 text-slate">
              <tr>
                <th className="px-4 py-3 font-normal">Service Name</th>
                <th className="px-4 py-3 font-normal">Email</th>
                <th className="px-4 py-3 font-normal">Biography</th>
                <th className="px-4 py-3 font-normal">Visible</th>
              </tr>
            </thead>
            <tbody>
              {services.map((provider) => (
                <tr key={provider.id} className="border-b border-ink/5 last:border-0 hover:bg-paper/30">
                  <td className="px-4 py-3 text-ink">{provider.businessName || "—"}</td>
                  <td className="px-4 py-3 text-slate">{provider.email}</td>
                  <td className="max-w-md px-4 py-3 text-slate">{provider.bio || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={provider.isListed ? "rounded-full bg-forest/10 px-2 py-1 text-xs text-forest" : "rounded-full bg-stamp/10 px-2 py-1 text-xs text-stamp"}>
                      {provider.isListed ? "Yes" : "No"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function StatsCard({ title, value, label }: { title: string; value: number; label: string }) {
  return (
    <div className="rounded-sm border border-ink/15 bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-forest hover:shadow-[4px_4px_0_0_rgba(31,61,52,0.12)]">
      <p className="text-sm text-slate">{title}</p>
      <p className="mt-2 font-serif text-3xl text-ink">{value}</p>
      <p className="mt-1 text-sm text-forest">{label}</p>
    </div>
  );
}
