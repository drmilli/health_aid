import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";
import { RequireSession } from "@/features/auth";
import { BookingsProvider } from "@/features/bookings/bookings-provider";

export default function PatientAppLayout({ children }: { children: ReactNode }) {
  return (
    <RequireSession>
      <BookingsProvider>
        <AppShell>{children}</AppShell>
      </BookingsProvider>
    </RequireSession>
  );
}
