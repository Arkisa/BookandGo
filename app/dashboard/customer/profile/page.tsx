"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";

export default function CustomerProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    Promise.all([fetch("/api/account/avatar"), fetch("/api/account/name")])
      .then(async ([avatarRes, nameRes]) => {
        const avatarData = await avatarRes.json();
        const nameData = await nameRes.json();
        if (!avatarRes.ok) throw new Error(avatarData.error ?? "Could not load your profile.");
        if (!nameRes.ok) throw new Error(nameData.error ?? "Could not load your profile.");
        setName(avatarData.name);
        setImage(avatarData.profileImage ?? null);
        setFirstName(nameData.firstName);
        setLastName(nameData.lastName);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load your profile."))
      .finally(() => setLoading(false));
  }, []);

  async function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setMessage("");
    setUploading(true);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/account/avatar", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not upload image.");
      setImage(data.profileImage);
      setMessage("Profile picture updated.");
      router.refresh(); // updates the avatar in the top nav
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setSaving(true);

    try {
      const res = await fetch("/api/account/name", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstName, lastName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not update your name.");
      setFirstName(data.firstName);
      setLastName(data.lastName);
      setName(data.name);
      setMessage("Name updated.");
      router.refresh(); // updates the name in the top nav
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update your name.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-sm border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus:border-forest focus:outline-none";

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">My profile</h1>

      {loading ? (
        <p className="mt-6 text-sm text-slate">Loading...</p>
      ) : (
        <>
          <div className="mt-8 flex items-center gap-5 rounded-sm border border-ink/15 bg-white p-5">
            <Avatar src={image} name={name || "You"} size={80} />
            <div>
              <p className="font-serif text-lg text-ink">{name}</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleChange}
                disabled={uploading}
                className="mt-2 text-sm text-slate"
              />
              <p className="mt-1 text-xs text-slate">JPG, PNG, or WEBP. Max 5MB.</p>
              {uploading && <p className="mt-1 text-xs text-slate">Uploading...</p>}
            </div>
          </div>

          <form
            onSubmit={handleSaveName}
            className="mt-6 rounded-sm border border-ink/15 bg-white p-5"
          >
            <h2 className="font-serif text-lg text-ink">Your name</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm text-slate">
                First name
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  maxLength={60}
                  required
                  className={inputClass}
                />
              </label>
              <label className="block text-sm text-slate">
                Last name
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  maxLength={60}
                  required
                  className={inputClass}
                />
              </label>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="mt-4 rounded-sm bg-forest px-4 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save name"}
            </button>
          </form>
        </>
      )}

      {error && <p className="mt-4 text-sm text-stamp">{error}</p>}
      {message && <p className="mt-4 text-sm text-forest">{message}</p>}
    </main>
  );
}