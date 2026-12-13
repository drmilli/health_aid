"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { NotificationItem } from "@health-aid/types";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { BellIcon, CheckIcon, LockIcon } from "@/components/app/icons";
import { Body, Screen, secondaryButton } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const PAGE = 50;
const stamp = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

export function NotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const show = useCallback((offset: number, page: { items: NotificationItem[] }) => {
    setError(null);
    setItems((current) => (offset === 0 ? page.items : [...(current ?? []), ...page.items]));
    setMore(page.items.length === PAGE);
  }, []);

  function load(offset: number) {
    api.notifications.inbox(offset).then((page) => show(offset, page), (caught) => setError(apiErrorMessage(caught)));
  }

  useEffect(() => {
    let live = true;
    api.notifications.inbox(0).then(
      (page) => { if (live) show(0, page); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, [show]);

  async function markRead(ids: string[]) {
    setBusy(true);
    setError(null);
    try {
      for (const id of ids) {
        const { read_at } = await api.notifications.markRead(id);
        setItems((current) => current?.map((item) => (item.id === id ? { ...item, read_at } : item)) ?? null);
      }
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const unread = items?.filter((item) => !item.read_at) ?? [];

  return (
    <Screen>
      <ScreenHeader
        title="Notifications"
        backHref="/settings"
        actions={<Link href="/settings/notifications" className="text-sm font-medium text-brand-700 hover:underline">Settings</Link>}
      />
      <Body>
        <p className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-900">
          <LockIcon className="mt-0.5 size-5 shrink-0" />
          To protect your privacy, notifications never include details. Check Bookings or Help &amp; support to see what changed.
        </p>

        {error && <Alert tone="danger" title="Couldn't update notifications">{error}</Alert>}

        {items === null ? (
          !error && <div className="grid place-items-center py-16"><Spinner label="Loading notifications" /></div>
        ) : items.length === 0 ? (
          <EmptyState title="No notifications yet" description="Booking reminders, order updates and replies from support will appear here." />
        ) : (
          <>
            {unread.length > 0 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-text-muted">{unread.length} unread</p>
                <button type="button" disabled={busy} onClick={() => void markRead(unread.map((item) => item.id))} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline disabled:opacity-50">
                  <CheckIcon className="size-4" />Mark all as read
                </button>
              </div>
            )}
            <ul className="divide-y divide-border overflow-hidden rounded-3xl bg-surface ring-1 ring-border">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={busy || (Boolean(item.read_at) && !item.href)}
                    onClick={() => {
                      if (!item.read_at) void markRead([item.id]);
                      if (item.href) router.push(item.href);
                    }}
                    className={cn("flex w-full items-start gap-3 p-4 text-left", !item.read_at && "bg-brand-50/50 hover:bg-brand-50")}
                  >
                    <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-surface-muted text-brand-700">
                      <BellIcon className="size-5" />
                      {!item.read_at && <span className="absolute right-1 top-1 size-2.5 rounded-full bg-danger-600 ring-2 ring-surface" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm", item.read_at ? "text-text" : "font-semibold text-text")}>{item.title}</span>
                      <span className="block text-sm text-text-muted">{item.body}</span>
                      <span className="block text-xs text-text-muted">{stamp.format(new Date(item.created_at))}{item.href ? " · Tap to open" : item.read_at ? "" : " · Tap to mark as read"}</span>
                    </span>
                    <span className="sr-only">{item.read_at ? "Read" : "Unread"}</span>
                  </button>
                </li>
              ))}
            </ul>
            {more && (
              <button type="button" onClick={() => load(items.length)} className={`${secondaryButton} w-full`}>Show older</button>
            )}
          </>
        )}
        {error && items === null && (
          <button type="button" onClick={() => load(0)} className={`${secondaryButton} w-full`}>Try again</button>
        )}
      </Body>
    </Screen>
  );
}
