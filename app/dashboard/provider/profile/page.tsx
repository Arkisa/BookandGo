"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type ProfileResponse = {
  businessName: string | null;
  bio: string | null;
  profileImage: string | null;
  isListed: boolean;
};

export default function ProviderProfile() {
  const router = useRouter();
  const [businessName, setBusinessName] = useState("");
  const [bio, setBio] = useState("");
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isListed, setIsListed] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [listingBusy, setListingBusy] = useState(false);
  const [listingMessage, setListingMessage] = useState("");
  const [listingError, setListingError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [imageError, setImageError] = useState("");
  const [imageMessage, setImageMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const res = await fetch("/api/provider/profile");
        const data = (await res.json()) as ProfileResponse & { error?: string };
        if (!res.ok) throw new Error(data.error ?? "Could not load your profile.");
        if (!active) return;

        setBusinessName(data.businessName ?? "");
        setBio(data.bio ?? "");
        setProfileImage(data.profileImage ?? null);
        setIsListed(data.isListed);
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Could not load your profile.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!imagePreview) return;
    return () => URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);

    try {
      const res = await fetch("/api/provider/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName, bio }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save changes.");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  }

  async function handleListingChange() {
    const nextIsListed = !isListed;
    setListingError("");
    setListingMessage("");
    setListingBusy(true);

    try {
      const res = await fetch("/api/provider/listing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isListed: nextIsListed }),
      });
      const data = (await res.json()) as { isListed?: unknown; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not update service visibility.");
      if (typeof data.isListed !== "boolean") {
        throw new Error("The server returned an invalid visibility setting.");
      }

      setIsListed(data.isListed);
      setListingMessage(data.isListed ? "Your business is now visible." : "Your business is hidden.");
    } catch (err) {
      setListingError(
        err instanceof Error ? err.message : "Could not update service visibility."
      );
    } finally {
      setListingBusy(false);
    }
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError("");
    setImageMessage("");
    setImagePreview(URL.createObjectURL(file));
    setUploading(true);

    const formData = new FormData();
    formData.append("image", file);

    try {
      const res = await fetch("/api/account/avatar", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { profileImage?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not upload image.");
      if (!data.profileImage) throw new Error("The server did not return the uploaded image.");

      setProfileImage(data.profileImage);
      setImagePreview(null);
      setImageMessage("Profile image updated.");
      router.refresh();
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (err) {
      setImageError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-2xl animate-pulse px-6 py-12 text-slate">
        Loading your profile...
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12">
        <p className="animate-fade-in text-sm text-stamp">{loadError}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="font-serif text-3xl text-ink">Business profile</h1>
      <p className="mt-2 text-slate">
        Edit your business details here. </p>

      <div className="mt-8">
        <button
          type="button"
          onClick={handleListingChange}
          disabled={listingBusy}
          className="inline-flex items-center gap-2 rounded-sm border border-ink/20 bg-white px-4 py-2 text-sm text-ink hover:border-forest disabled:opacity-60"
        >
          {listingBusy && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" />
          )}
          {listingBusy ? "Updating..." : isListed ? "Hide Business" : "Show Service"}
        </button>
        {listingError && (
          <p key={listingError} className="mt-2 animate-shake text-sm text-stamp">
            {listingError}
          </p>
        )}
        {listingMessage && (
          <p className="mt-2 animate-fade-in text-sm text-forest">{listingMessage}</p>
        )}
      </div>

      <form
        onSubmit={handleSave}
        className="mt-6 animate-fade-up space-y-4 rounded-sm border border-ink/15 bg-white p-5"
      >
        <div>
          <label className="text-sm text-slate" htmlFor="businessName">
            Service Name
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
            Biography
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

        <div>
          <label className="text-sm text-slate" htmlFor="profileImage">
            Profile Image
          </label>
          <div className="mt-2 flex items-center gap-5">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-ink/15 bg-paper">
              {imagePreview || profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={imagePreview ?? profileImage}
                  src={imagePreview ?? profileImage ?? ""}
                  alt="Business profile preview"
                  className={`h-full w-full animate-fade-in object-cover ${
                    uploading ? "animate-pulse opacity-70" : ""
                  }`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-slate">
                  No photo
                </div>
              )}
            </div>
            <div>
              <input
                id="profileImage"
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                disabled={uploading}
                className="text-sm text-slate"
              />
              <p className="mt-1 text-xs text-slate">JPG, PNG, or WEBP. Max 5MB.</p>
              {uploading && (
                <p className="mt-1 animate-pulse text-xs text-slate">Uploading image...</p>
              )}
              {imageError && (
                <p key={imageError} className="mt-1 animate-shake text-sm text-stamp">
                  {imageError}
                </p>
              )}
              {imageMessage && (
                <p className="mt-1 animate-fade-in text-sm text-forest">{imageMessage}</p>
              )}
            </div>
          </div>
        </div>

        {error && (
          <p key={error} className="animate-shake text-sm text-stamp">
            {error}
          </p>
        )}
        {saved && <p className="animate-fade-in text-sm text-forest">Details updated.</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-sm bg-forest px-5 py-2 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
        >
          {saving && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
          )}
          {saving ? "Updating..." : "Update Details"}
        </button>
      </form>
    </main>
  );
}