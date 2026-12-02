import { getServerSession } from "next-auth/next";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DashboardNav } from "@/components/DashboardNav";
import { DeactivationGuard } from "@/components/DeactivationGuard";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  // A deactivated user still has a valid login token, so check the database
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { status: true, profileImage: true, name: true },
  });
  if (user?.status === "DEACTIVATED") redirect("/account-deactivated");

  return (
    <div className="min-h-screen bg-paper">
      <DeactivationGuard />
      <DashboardNav
        role={session.user.role}
        name={user?.name ?? session.user.name}
        image={user?.profileImage ?? null}
      />
      {children}
    </div>
  );
}