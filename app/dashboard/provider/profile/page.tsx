"use client";

import { useEffect, useRef, useState } from "react";

export default function BusinessProfilePage() {
  const [businessName, setBusinessName] = useState("");
  const [bio, setBio] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/provider/profile")
      .then((res) => res.json())
      .then((data) => {
        setBusinessName(data.businessName ?? "");
        setBio(data.bio ?? "");
        setProfileImage(data.profileImage ?? null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);

    const res = await fetch("/api/provider/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessName, bio }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Could not save changes.");
      return;
    }

    setSaved(true);
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError("");
    setUploading(true);

    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch("/api/provider/profile/image", {
      method: "POST",
      body: formData,
    });

    setUploading(false);

    if (!res.ok) {
      const data = await res.json();
      setImageError(data.error ?? "Could not upload image.");
      return;
    }

    const data = await res.json();
    setProfileImage(data.profileImage);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  if (loading) return <main className="mx-auto max-w-2xl px-6 py-12 text-slate">Loading...</main>;

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Business profile</h1>
      <p className="mt-2 text-slate">
        This is what customers see before they book with you.
      </p>

      <div className="mt-8 flex items-center gap-5 rounded-sm border border-ink/15 bg-white p-5">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-ink/15 bg-paper">
          {profileImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profileImage} alt="Business profile" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xs text-slate">
              No photo
            </div>
          )}
        </div>
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            disabled={uploading}
            className="text-sm text-slate"
          />
          <p className="mt-1 text-xs text-slate">JPG, PNG, or WEBP. Max 5MB.</p>
          {uploading && <p className="mt-1 text-xs text-slate">Uploading...</p>}
          {imageError && <p className="mt-1 text-sm text-stamp">{imageError}</p>}
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-6 space-y-4 rounded-sm border border-ink/15 bg-white p-5">
        <div>
          <label className="text-sm text-slate" htmlFor="businessName">
            Business name
          </label>
          <input
            id="businessName"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
            className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-sm text-slate" htmlFor="bio">
            About your business
          </label>
          <textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="What you offer, your experience, what makes you different..."
            className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="text-sm text-stamp">{error}</p>}
        {saved && <p className="text-sm text-forest">Saved.</p>}

        <button
          type="submit"
          className="rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark"
        >
          Save changes
        </button>
      </form>
    </main>
  );
}