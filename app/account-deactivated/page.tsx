"use client";

import { useEffect } from "react";
import { signOut } from "next-auth/react";

export default function AccountDeactivatedPage() {
  // Clear the login so a deactivated account is fully signed out
  useEffect(() => {
    signOut({ redirect: false });
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-16 text-center">
      <h1 className="font-serif text-3xl text-ink">Account deactivated</h1>
      <p className="mt-3 text-sm text-slate">
        Your account has been deactivated by an administrator. Contact
        support if you believe this is an error.
      </p>
    </main>
  );
}