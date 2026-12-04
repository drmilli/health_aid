import type { ReactNode } from "react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";

const items: PortalNavItem[] = [
  { href: "/partner", label: "Overview", icon: "HomeIcon" },
  { href: "/partner/onboarding", label: "Onboarding", icon: "FileIcon" },
  { href: "/partner/services", label: "Services & prices", icon: "ListIcon" },
  { href: "/partner/calendar", label: "Availability", icon: "CalendarIcon" },
  { href: "/partner/bookings", label: "Bookings", icon: "BuildingIcon", badge: "6" },
  { href: "/partner/orders", label: "Orders", icon: "PackageIcon", badge: "3" },
  { href: "/partner/results", label: "Results upload", icon: "FlaskIcon" },
  { href: "/partner/inventory", label: "Inventory", icon: "ChartIcon" },
  { href: "/partner/payouts", label: "Payouts & reports", icon: "WalletIcon" },
];

export default function PartnerLayout({ children }: { children: ReactNode }) {
  return <PortalShell workspace="Partner" root="/partner" org="Demo Diagnostics Lab" items={items}>{children}</PortalShell>;
}
