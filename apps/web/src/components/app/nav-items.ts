import type { ComponentType, SVGProps } from "react";
import {
  BellIcon,
  CalendarIcon,
  CartIcon,
  FlaskIcon,
  FolderIcon,
  HeartIcon,
  HelpIcon,
  HomeIcon,
  PackageIcon,
  PillIcon,
  SearchIcon,
  AssistantIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from "./icons";

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

export const sidebarGroups: { label?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/dashboard", label: "Home", icon: HomeIcon },
      { href: "/search", label: "Find care", icon: SearchIcon },
      { href: "/bookings", label: "Bookings", icon: CalendarIcon },
      { href: "/assistant", label: "Assistant", icon: AssistantIcon },
    ],
  },
  {
    label: "Care",
    items: [
      { href: "/pharmacy", label: "Pharmacy", icon: PillIcon },
      { href: "/labs", label: "Labs & imaging", icon: FlaskIcon },
      { href: "/wellness", label: "Preventive & wellness", icon: HeartIcon },
      { href: "/shop", label: "Equipment shop", icon: CartIcon },
      { href: "/orders", label: "Orders", icon: PackageIcon },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/records", label: "Records", icon: FolderIcon },
      { href: "/wallet", label: "Wallet", icon: WalletIcon },
      { href: "/family", label: "Family", icon: UsersIcon },
      { href: "/notifications", label: "Notifications", icon: BellIcon },
      { href: "/support", label: "Help & support", icon: HelpIcon },
    ],
  },
];

/** Mobile bottom tabs: five equal tabs, the assistant in the middle like any other. */
export const tabItems: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: HomeIcon },
  { href: "/bookings", label: "Bookings", icon: CalendarIcon },
  { href: "/assistant", label: "Assistant", icon: AssistantIcon },
  { href: "/records", label: "Records", icon: FolderIcon },
  { href: "/settings", label: "Profile", icon: UserIcon },
];

/** Full-screen flows hide the mobile tab bar, like native detail screens. */
export const immersivePrefixes = ["/assistant", "/providers/", "/book", "/consult/", "/onboarding", "/cart", "/products/", "/services/", "/settings/personal", "/pharmacy/prescription", "/bookings/"];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
