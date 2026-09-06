import Link from "next/link";
import { SignOutButton } from "./SignOutButton";
import { Role } from "@prisma/client";

const linksByRole: Record<Role, { href: string; label: string }[]> = {
  CUSTOMER: [
    { href: "/dashboard/customer", label: "Browse services" },
    { href: "/dashboard/customer/bookings", label: "My bookings" },
  ],
    PROVIDER: [
    { href: "/dashboard/provider", label: "Overview" },
    { href: "/dashboard/provider/profile", label: "Business profile" },
    { href: "/dashboard/provider/services", label: "Prices" },
    { href: "/dashboard/provider/availability", label: "Availability" },
    { href: "/dashboard/provider/calendar", label: "Calendar" },
    { href: "/dashboard/provider/bookings", label: "Requests" },
  ],
  ADMIN: [{ href: "/dashboard/admin", label: "Users" }],
};

export function DashboardNav({
  role,
  name,
}: {
  role: Role;
  name: string;
}) {
  return (
    <header className="border-b border-ink/10 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-serif text-lg text-ink">
            BookandGo
          </Link>
          <nav className="flex gap-5 text-sm text-slate">
            {linksByRole[role].map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-ink">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate">
          <span>{name}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
