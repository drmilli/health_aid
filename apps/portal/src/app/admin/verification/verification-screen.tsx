"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { DirectoryQueueItem } from "@health-aid/types";
import { Alert, cn, EmptyState, PageHeader, Spinner, formatDate } from "@health-aid/ui";
import { BuildingIcon, ChevronRight, StethoscopeIcon } from "@health-aid/ui/icons";
import { adminError, categoryLabel, chip, statusLabel, statusTone } from "@/features/admin/admin";
import { api } from "@/lib/api";

type Tab = "providers" | "partners";

/** Clinicians and partner organisations, waiting for review first. */
export function VerificationScreen() {
  const params = useSearchParams();
  const router = useRouter();
  const tab: Tab = params.get("tab") === "partners" ? "partners" : "providers";
  const [items, setItems] = useState<DirectoryQueueItem[] | null>(null);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    api.directory.queue(tab, offset).then(
      (page) => { if (live) { setItems(page.items); setMore(page.items.length === page.limit); } },
      (caught) => { if (live) setError(adminError(caught)); },
    );
    return () => { live = false; };
  }, [tab, offset]);

  const select = (next: Tab) => { if (next === tab) return; setItems(null); setError(null); setOffset(0); router.replace(next === "partners" ? "/admin/verification?tab=partners" : "/admin/verification"); };
  const Icon = tab === "providers" ? StethoscopeIcon : BuildingIcon;

  return (
    <div className="space-y-6">
      <PageHeader title="Verification" description="Check licences and registrations before anyone appears to patients. Only verified clinicians and partners are shown on Health Aid." />
      <div role="tablist" className="inline-flex rounded-xl bg-surface p-1 ring-1 ring-border">
        {(["providers", "partners"] as const).map((value) => (
          <button key={value} role="tab" aria-selected={tab === value} onClick={() => select(value)} className={cn("rounded-lg px-4 py-2 text-sm font-medium", tab === value ? "bg-brand-50 text-brand-800" : "text-text-muted hover:text-text")}>
            {value === "providers" ? "Clinicians" : "Partners"}
          </button>
        ))}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {!items && !error ? (
        <div className="grid place-items-center py-16"><Spinner label="Loading" /></div>
      ) : items && items.length === 0 ? (
        <EmptyState title={tab === "providers" ? "No clinicians yet" : "No partners yet"} description="Profiles appear here once they're created." />
      ) : items ? (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={`/admin/verification/${tab}/${item.id}`} className="flex flex-wrap items-center gap-4 p-4 hover:bg-surface-muted">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-text">{item.name}</p>
                  <p className="text-sm text-text-muted">
                    {tab === "providers" ? item.detail : categoryLabel[item.detail] ?? item.detail}
                    {item.licence_expires_on && ` · Licence until ${formatDate(item.licence_expires_on)}`}
                    {item.status === "verified" && item.verification_expires_at && ` · Check again by ${formatDate(item.verification_expires_at)}`}
                  </p>
                </div>
                <span className={cn(chip, statusTone[item.status])}>{statusLabel[item.status]}</span>
                <ChevronRight className="size-4 text-text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {(offset > 0 || more) && (
        <div className="flex gap-2">
          <button disabled={offset === 0} onClick={() => { setItems(null); setOffset(Math.max(0, offset - 50)); }} className="text-sm font-medium text-brand-700 disabled:text-text-muted">Previous</button>
          <button disabled={!more} onClick={() => { setItems(null); setOffset(offset + 50); }} className="text-sm font-medium text-brand-700 disabled:text-text-muted">Next</button>
        </div>
      )}
    </div>
  );
}
