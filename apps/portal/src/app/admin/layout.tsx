import type { ReactNode } from "react";
import { PortalShell, type PortalNavItem } from "@/components/portal-shell";
import { StaffGate } from "@/features/auth/staff-gate";

const items: PortalNavItem[] = [
  { href: "/admin", label: "Overview", icon: "HomeIcon" },
  { href: "/admin/verification", label: "Verification", icon: "ShieldCheck" },
  { href: "/admin/medicines", label: "Medicines list", icon: "PillIcon" },
  { href: "/admin/roles", label: "Staff access", icon: "KeyIcon" },
  { href: "/admin/users", label: "Accounts", icon: "UsersIcon" },
  { href: "/admin/audit-logs", label: "Audit log", icon: "ReceiptIcon" },
  { href: "/admin/orders", label: "Orders & bookings", icon: "PackageIcon" },
  { href: "/admin/disputes", label: "Disputes & refunds", icon: "AlertIcon" },
  { href: "/admin/hygiene", label: "Fumigation & hygiene", icon: "SparklesIcon" },
  { href: "/admin/wallet", label: "Wallet settings", icon: "WalletIcon" },
  { href: "/admin/commissions", label: "Commissions & pricing", icon: "ReceiptIcon" },
  { href: "/admin/content", label: "Content moderation", icon: "FileIcon" },
  { href: "/admin/analytics", label: "Analytics", icon: "ChartIcon" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <StaffGate role="admin">
      <PortalShell workspace="Admin" root="/admin" org="Health Aid operations" items={items}>{children}</PortalShell>
    </StaffGate>
  );
}
