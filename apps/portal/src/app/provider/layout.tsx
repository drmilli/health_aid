import type { ReactNode } from "react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";

const items: PortalNavItem[] = [
  { href: "/provider", label: "Today", icon: "HomeIcon" },
  { href: "/provider/schedule", label: "Schedule", icon: "CalendarIcon" },
  { href: "/provider/consult-room", label: "Consult room", icon: "VideoIcon" },
  { href: "/provider/patients", label: "Patients", icon: "UsersIcon" },
  { href: "/provider/prescriptions", label: "E-prescribing", icon: "PillIcon" },
  { href: "/provider/referrals", label: "Referrals", icon: "MapPinIcon" },
  { href: "/provider/programmes", label: "Programmes", icon: "HeartIcon" },
  { href: "/provider/earnings", label: "Earnings", icon: "WalletIcon" },
  { href: "/provider/reviews", label: "Reviews", icon: "ChartIcon" },
];

export default function ProviderLayout({ children }: { children: ReactNode }) {
  return <PortalShell workspace="Provider" root="/provider" org="Dr. Adaeze Okonkwo · Primary care" items={items}>{children}</PortalShell>;
}
