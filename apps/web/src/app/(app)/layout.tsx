import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";
import { RequireSession } from "@/features/auth";
import { BookingsProvider } from "@/features/bookings/bookings-provider";

/** Signed-in and sign-in pages stay out of search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PatientAppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <BookingsProvider>
        <AppShell>{children}</AppShell>
      </BookingsProvider>
    </RequireSession>
  );
}
