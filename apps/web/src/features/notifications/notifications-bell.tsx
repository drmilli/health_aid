"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BellIcon } from "@/components/app/icons";
import { api } from "@/lib/api";

/** Bell linking to the inbox, with a dot when the newest page has anything unread. */
export function NotificationsBell() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let live = true;
    api.notifications
      .inbox(0)
      .then((page) => { if (live) setUnread(page.items.filter((item) => !item.read_at).length); })
      .catch(() => { /* The bell still links to the inbox, which shows the error. */ });
    return () => { live = false; };
  }, []);

  const label = unread ? `Notifications, ${unread}${unread >= 50 ? " or more" : ""} unread` : "Notifications";
  return (
    <Link href="/notifications" aria-label={label} className="relative grid size-11 shrink-0 place-items-center rounded-full bg-surface text-text ring-1 ring-border hover:bg-surface-muted">
      <BellIcon className="size-5" />
      {unread > 0 && <span className="absolute right-3 top-3 size-2 rounded-full bg-danger-600 ring-2 ring-surface" />}
    </Link>
  );
}
