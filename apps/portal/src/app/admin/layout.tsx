import type { ReactNode } from "react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";

const items: PortalNavItem[] = [
  { href: "/admin", label: "Overview", icon: "HomeIcon" },
  { href: "/admin/verification", label: "Verification", icon: "ShieldCheck", badge: "5" },
  { href: "/admin/users", label: "Users", icon: "UsersIcon" },
  { href: "/admin/orders", label: "Orders & bookings", icon: "PackageIcon" },
  { href: "/admin/disputes", label: "Disputes & refunds", icon: "AlertIcon", badge: "3" },
  { href: "/admin/commissions", label: "Commissions & pricing", icon: "WalletIcon" },
  { href: "/admin/content", label: "Content moderation", icon: "FileIcon", badge: "4" },
  { href: "/admin/analytics", label: "Analytics", icon: "ChartIcon" },
  { href: "/admin/audit-logs", label: "Audit logs", icon: "ReceiptIcon" },
  { href: "/admin/roles", label: "Roles & access", icon: "LockIcon" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <PortalShell workspace="Admin" root="/admin" org="Health Aid operations" items={items}>{children}</PortalShell>;
}
