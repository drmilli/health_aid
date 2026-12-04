"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@health-aid/ui";
import { useSession } from "./session-provider";

/**
 * Client-side gate for the signed-in patient area. This is a UX convenience only:
 * the API enforces authentication, onboarding, consent and resource access.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const onboardingRequired = session.status === "authenticated" && session.user.onboardingRequired;

  useEffect(() => {
    if (session.status === "anonymous") {
      router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
    } else if (onboardingRequired) {
      router.replace("/onboarding");
    }
  }, [session.status, onboardingRequired, pathname, router]);

  if (session.status !== "authenticated" || onboardingRequired) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-brand-600">
        <Spinner label="Checking your session" />
      </div>
    );
  }
  return <>{children}</>;
}
