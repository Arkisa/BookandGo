"use client";

import { useEffect, useState } from "react";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
};

export default function AdminDashboard() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refresh() {
    setError("");
    try {
      const res = await fetch("/api/admin/users");
      if (!res.ok) throw new Error("Could not load users.");

      const data: User[] = await res.json();
      if (!Array.isArray(data)) throw new Error("Could not load users.");
      setUsers(data);
    } catch {
      setUsers([]);
      setError("Could not load users.");
    }
  }

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, []);

  async function toggleStatus(id: string) {
    try {
      const res = await fetch(`/api/admin/users/${id}/status`, { method: "PATCH" });
      if (!res.ok) throw new Error("Could not update user status.");
      await refresh();
    } catch {
      setError("Could not update user status.");
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Users</h1>

      {loading && <p className="mt-6 text-sm text-slate">Loading...</p>}
      {error && <p className="mt-6 text-sm text-stamp">{error}</p>}

      <div className="mt-6 overflow-hidden rounded-sm border border-ink/15 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/10 text-slate">
            <tr>
              <th className="px-4 py-3 font-normal">Name</th>
              <th className="px-4 py-3 font-normal">Email</th>
              <th className="px-4 py-3 font-normal">Role</th>
              <th className="px-4 py-3 font-normal">Status</th>
              <th className="px-4 py-3 font-normal"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-ink/5 last:border-0">
                <td className="px-4 py-3 text-ink">{u.name}</td>
                <td className="px-4 py-3 text-slate">{u.email}</td>
                <td className="px-4 py-3 text-slate">{u.role}</td>
                <td className="px-4 py-3">
                  <span className={u.status === "DEACTIVATED" ? "text-stamp" : "text-forest"}>
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {u.role !== "ADMIN" && (
                    <button onClick={() => toggleStatus(u.id)} className="text-sm text-forest hover:underline">
                      {u.status === "DEACTIVATED" ? "Reactivate" : "Deactivate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
