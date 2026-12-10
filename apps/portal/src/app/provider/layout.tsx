import type { ReactNode } from "react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";
import { StaffGate } from "@/features/auth/staff-gate";

const items: PortalNavItem[] = [
  { href: "/provider", label: "Today", icon: "HomeIcon" },
  { href: "/provider/schedule", label: "Schedule", icon: "CalendarIcon" },
  { href: "/provider/visits", label: "Online visits", icon: "VideoIcon" },
  { href: "/provider/patients", label: "Patients", icon: "UsersIcon" },
  { href: "/provider/prescriptions", label: "E-prescribing", icon: "PillIcon" },
  { href: "/provider/referrals", label: "Referrals", icon: "MapPinIcon" },
  { href: "/provider/programmes", label: "Programmes", icon: "HeartIcon" },
  { href: "/provider/earnings", label: "Earnings", icon: "WalletIcon" },
  { href: "/provider/reviews", label: "Reviews", icon: "ChartIcon" },
];

export default function ProviderLayout({ children }: { children: ReactNode }) {
  return (
    <StaffGate role="provider">
      <PortalShell workspace="Provider" root="/provider" org="Your practice" items={items}>{children}</PortalShell>
    </StaffGate>
  );
}
