"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

// Re-checks the account on every page change, so a deactivated user is
// moved out as soon as they click anything.
export function DeactivationGuard() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    fetch("/api/account/status").then((res) => {
      if (res.status === 403) router.replace("/account-deactivated");
    });
  }, [pathname, router]);

  return null;
}