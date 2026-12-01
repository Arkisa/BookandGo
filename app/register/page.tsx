"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "provider" ? "PROVIDER" : "CUSTOMER";
  const [role, setRole] = useState<"CUSTOMER" | "PROVIDER">(initialRole);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const form = new FormData(e.currentTarget);
    const password = form.get("password") as string;
    const confirmPassword = form.get("confirmPassword") as string;
    const ageValue = form.get("age");
    const age =
      typeof ageValue === "string" && ageValue.trim() !== ""
        ? Number(ageValue)
        : undefined;

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        email: form.get("email"),
        password,
        role,
        age,
      }),
    });
    setLoading(false);

    if (!res.ok) {
      let message = "Something went wrong.";
      try {
        const data = await res.json();
        message = data.error ?? message;
      } catch {
        // response body wasn't JSON (server crashed) - keep the generic message
      }
      setError(message);
      return;
    }

    router.push("/login?registered=1");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-16">
      <h1 className="font-serif text-3xl text-ink">Create an account</h1>
      <p className="mt-2 text-sm text-slate">
        Join as a customer to book services, or a provider to offer them.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm text-slate" htmlFor="firstName">
              First name
            </label>
            <input
              id="firstName"
              name="firstName"
              required
              className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-sm text-slate" htmlFor="lastName">
              Last name
            </label>
            <input
              id="lastName"
              name="lastName"
              required
              className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-sm text-slate" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-sm text-slate" htmlFor="age">
            Age (optional)
          </label>
          <input
            id="age"
            name="age"
            type="number"
            min={13}
            max={120}
            step={1}
            className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <span className="text-sm text-slate">I am a</span>
          <div className="mt-1 flex gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={role === "CUSTOMER"}
                onChange={() => setRole("CUSTOMER")}
              />
              Customer
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={role === "PROVIDER"}
                onChange={() => setRole("PROVIDER")}
              />
              Service provider
            </label>
          </div>
        </div>

        <div>
          <label className="text-sm text-slate" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="text-sm text-slate" htmlFor="confirmPassword">
            Confirm password
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            className="mt-1 w-full rounded-sm border border-ink/20 px-3 py-2 text-sm"
          />
        </div>

        {error && <p className="text-sm text-stamp">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-sm bg-forest px-5 py-2.5 text-sm text-paper hover:bg-forestDark disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-sm text-slate">
        Already have an account?{" "}
        <Link href="/login" className="text-forest hover:underline">
          Log in
        </Link>
      </p>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}