"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@health-aid/ui";
import { CalendarIcon, FlaskIcon, PackageIcon, RefreshIcon, WalletIcon } from "@/components/app/icons";
import { Body, Screen, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";

/** Sample inbox for the demo. Messages follow the discreet-notification style for private care. */
const sample = [
  { id: "n1", icon: CalendarIcon, title: "Appointment reminder", body: "Your video consultation with Dr. Adaeze Okonkwo is in 2 days.", time: "2h ago", href: "/bookings", tone: "bg-brand-50 text-brand-600" },
  { id: "n2", icon: PackageIcon, title: "Pharmacist reviewing your order", body: "Order HA-1042: a substitution has been suggested. Please review.", time: "5h ago", href: "/orders/HA-1042", tone: "bg-amber-50 text-amber-700" },
  { id: "n3", icon: FlaskIcon, title: "Result ready", body: "A new result has arrived in your records.", time: "Yesterday", href: "/records?tab=results", tone: "bg-emerald-50 text-emerald-700" },
  { id: "n4", icon: WalletIcon, title: "Refund on the way", body: "₦1,200 refund for order HA-1040 is being processed.", time: "Yesterday", href: "/wallet", tone: "bg-violet-50 text-violet-700" },
  { id: "n5", icon: RefreshIcon, title: "You have an update from Health Aid", body: "Open the app to view it.", time: "3 days ago", href: "/records", tone: "bg-surface-muted text-text-muted" },
];

export function NotificationsScreen() {
  const [read, setRead] = useState<string[]>(["n5"]);
  return (
    <Screen>
      <ScreenHeader title="Notifications" backHref="/dashboard" actions={<button type="button" onClick={() => setRead(sample.map((item) => item.id))} className="text-sm font-medium text-brand-600">Mark all read</button>} />
      <Body>
        <ul className="overflow-hidden rounded-3xl bg-surface ring-1 ring-border">
          {sample.map((item) => {
            const Icon = item.icon;
            const unread = !read.includes(item.id);
            return (
              <li key={item.id} className="border-b border-border last:border-0">
                <Link href={item.href} onClick={() => setRead((current) => [...current, item.id])} className={cn("flex gap-3.5 p-4 hover:bg-surface-muted", unread && "bg-brand-50/40")}>
                  <Icon className="mt-0.5 size-[22px] shrink-0 text-brand-700" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2"><span className={cn("text-sm", unread ? "font-semibold text-brand-900" : "font-medium")}>{item.title}</span>{unread && <span className="size-2 rounded-full bg-brand-600" aria-label="Unread" />}</span>
                    <span className="block text-sm text-text-muted">{item.body}</span>
                    <span className="mt-1 block text-xs text-text-muted">{item.time}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/settings/notifications" className={secondaryButton}>Notification settings</Link>
        <p className="text-center text-xs text-text-muted">Sample notifications for the demo.</p>
      </Body>
    </Screen>
  );
}
