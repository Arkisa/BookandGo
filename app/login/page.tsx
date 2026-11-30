"use client";

import { useState, Suspense } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const justRegistered = params.get("registered") === "1";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });

    setLoading(false);

    if (res?.error === "ACCOUNT_DEACTIVATED") {
      router.push("/account-deactivated");
      return;
    }
    if (res?.error) {
      setError("Invalid email or password");
      return;
    }

    const session = await getSession();
    const role = session?.user.role;
    if (role === "ADMIN") router.push("/dashboard/admin");
    else if (role === "PROVIDER") router.push("/dashboard/provider");
    else router.push("/dashboard/customer");
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-16">
      <h1 className="font-serif text-3xl text-ink">Log in</h1>

      {justRegistered && (
        <p className="mt-2 text-sm text-forest">
          Account created — log in to continue.
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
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
          <label className="text-sm text-slate" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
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
          {loading ? "Logging in..." : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-sm text-slate">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-forest hover:underline">
          Register now
        </Link>
      </p>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}