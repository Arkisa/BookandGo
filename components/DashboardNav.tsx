import Link from "next/link";
import { SignOutButton } from "./SignOutButton";
import { Avatar } from "./Avatar";
import { Role } from "@prisma/client";

const linksByRole: Record<Role, { href: string; label: string }[]> = {
  CUSTOMER: [
    { href: "/dashboard/customer", label: "Browse services" },
    { href: "/dashboard/customer/bookings", label: "My bookings" },
    { href: "/dashboard/customer/profile", label: "My profile" },
  ],
  PROVIDER: [
    { href: "/dashboard/provider", label: "Overview" },
    { href: "/dashboard/provider/profile", label: "Business profile" },
    { href: "/dashboard/provider/services", label: "Services" },
    { href: "/dashboard/provider/availability", label: "Availability" },
    { href: "/dashboard/provider/calendar", label: "Calendar" },
    { href: "/dashboard/provider/bookings", label: "Requests" },
  ],
  ADMIN: [{ href: "/dashboard/admin", label: "Users" }],
};

export function DashboardNav({
  role,
  name,
  image,
}: {
  role: Role;
  name: string;
  image?: string | null;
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
              <Link
                key={link.href}
                href={link.href}
                className="relative pb-0.5 hover:text-ink after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-forest after:transition-transform after:duration-300 hover:after:scale-x-100"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate">
          <Avatar src={image} name={name} size={32} />
          <span>{name}</span>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}