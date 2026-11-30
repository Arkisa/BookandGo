"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";

export default function CustomerProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/account/avatar")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Could not load your profile.");
        setName(data.name);
        setImage(data.profileImage ?? null);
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

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">My profile</h1>

      {loading ? (
        <p className="mt-6 text-sm text-slate">Loading...</p>
      ) : (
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
      )}

      {error && <p className="mt-4 text-sm text-stamp">{error}</p>}
      {message && <p className="mt-4 text-sm text-forest">{message}</p>}
    </main>
  );
}