import Link from "next/link";

export default function AccessDeniedPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-16 text-center">
      <h1 className="font-serif text-3xl text-ink">Access denied</h1>
      <p className="mt-3 text-sm text-slate">
        You don&apos;t have permission to view that page. If you think
        this is a mistake, try logging in with the right account.
      </p>
      <Link
        href="/login"
        className="mt-6 rounded-sm bg-forest px-5 py-2.5 text-sm text-paper hover:bg-forestDark"
      >
        Back to login
      </Link>
    </main>
  );
}
