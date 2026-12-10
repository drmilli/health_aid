"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Spinner } from "@health-aid/ui";
import { useStaffSession } from "./staff-session";

/** Shows a workspace only to signed-in staff with the given role. The API checks again on every call. */
export function StaffGate({ role, children }: { role: string; children: ReactNode }) {
  const { session } = useStaffSession();
  const router = useRouter();
  useEffect(() => {
    if (session.status === "anonymous") router.replace("/sign-in");
  }, [session.status, router]);

  if (session.status !== "authenticated")
    return <div className="grid min-h-dvh place-items-center"><Spinner label="Checking your sign-in" /></div>;
  if (!session.me.roles.includes(role))
    return (
      <div className="grid min-h-dvh place-items-center p-6 text-center">
        <div className="max-w-sm space-y-2">
          <p className="font-semibold text-text">This workspace isn&apos;t part of your account</p>
          <p className="text-sm text-text-muted">Ask a Health Aid administrator if you think you should have access.</p>
        </div>
      </div>
    );
  return <>{children}</>;
}
