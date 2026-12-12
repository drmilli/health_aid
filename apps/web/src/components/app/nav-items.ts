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
  SparklesIcon,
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

/**
 * Screens not connected to the API yet. Their routes show "Coming soon" and every menu leaves them
 * out. Remove a prefix here once its screen is connected.
 */
export const unavailablePrefixes = [
  "/pharmacy/prescription",
  "/wellness",
  "/products",
  "/cart",
  "/records/results",
  "/family",
  "/facilities",
  "/services",
];

export function isAvailable(href: string): boolean {
  const path = href.split(/[?#]/)[0] ?? href;
  return !unavailablePrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

const allSidebarGroups: { label?: string; items: NavItem[] }[] = [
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
      { href: "/equipment", label: "Medical equipment", icon: CartIcon },
      { href: "/hygiene", label: "Fumigation & hygiene", icon: SparklesIcon },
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

export const sidebarGroups = allSidebarGroups
  .map((group) => ({ ...group, items: group.items.filter((item) => isAvailable(item.href)) }))
  .filter((group) => group.items.length > 0);

/** Mobile bottom tabs: five equal tabs, the assistant in the middle like any other. */
export const tabItems: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: HomeIcon },
  { href: "/search", label: "Find care", icon: SearchIcon },
  { href: "/assistant", label: "Assistant", icon: AssistantIcon },
  { href: "/bookings", label: "Bookings", icon: CalendarIcon },
  { href: "/settings", label: "Profile", icon: UserIcon },
];

/** Full-screen flows hide the mobile tab bar, like native detail screens. */
export const immersivePrefixes = ["/assistant", "/providers/", "/book", "/consult/", "/onboarding", "/cart", "/products/", "/services/", "/settings/personal", "/pharmacy/prescription", "/bookings/"];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
