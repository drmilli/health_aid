"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType, type SVGProps } from "react";
import { Alert, PageHeader } from "@health-aid/ui";
import { AlertIcon, FileIcon, KeyIcon, PillIcon, ShieldCheck } from "@health-aid/ui/icons";
import { adminError, panel } from "@/features/admin/admin";
import { api } from "@/lib/api";

type Counts = { clinicians: number; partners: number; noPasskey: number; medicines: number; money: number; reviews: number };

function Tile({ href, icon: Icon, value, title, hint }: { href: string; icon: ComponentType<SVGProps<SVGSVGElement>>; value: number | null; title: string; hint: string }) {
  return (
    <Link href={href} className={`${panel} block transition hover:ring-brand-300`}>
      <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="size-5" /></span>
      <p className="mt-4 text-3xl font-semibold tabular-nums text-text">{value ?? "–"}</p>
      <p className="mt-1 font-medium text-text">{title}</p>
      <p className="text-sm text-text-muted">{hint}</p>
    </Link>
  );
}

/** What needs an administrator's attention today. */
export function OverviewScreen() {
  const [counts, setCounts] = useState<Counts | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([api.directory.queue("providers"), api.directory.queue("partners"), api.admin.staff(), api.clinical.formularyList(), api.finance.refunds(), api.finance.disputes(), api.finance.flagged(), api.reviews.queue()]).then(
      ([clinicians, partners, staff, medicines, refunds, disputes, flagged, reviews]) => {
        if (!live) return;
        setCounts({
          clinicians: clinicians.items.filter((item) => item.status === "pending").length,
          partners: partners.items.filter((item) => item.status === "pending").length,
          noPasskey: staff.items.filter((item) => item.passkeys === 0 && item.status === "active").length,
          medicines: medicines.items.filter((item) => item.enabled).length,
          money:
            refunds.items.filter((item) => ["requested", "approved", "processing", "failed"].includes(item.status)).length +
            disputes.items.filter((item) => item.status === "open").length +
            flagged.items.length,
          reviews: reviews.items.length,
        });
      },
      (caught) => { if (live) setError(adminError(caught)); },
    );
    return () => { live = false; };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" description="What needs your attention. Every change you make here is recorded in the audit log." />
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Tile href="/admin/verification" icon={ShieldCheck} value={counts?.clinicians ?? null} title="Clinicians to review" hint="Licence checks waiting for a decision" />
        <Tile href="/admin/verification?tab=partners" icon={ShieldCheck} value={counts?.partners ?? null} title="Partners to review" hint="Clinics, labs and pharmacies waiting" />
        <Tile href="/admin/disputes" icon={AlertIcon} value={counts?.money ?? null} title="Refunds and disputes" hint="Open refunds, card disputes and flagged payments" />
        <Tile href="/admin/content" icon={FileIcon} value={counts?.reviews ?? null} title="Reviews to check" hint="Patient reviews waiting to be published" />
        <Tile href="/admin/roles" icon={KeyIcon} value={counts?.noPasskey ?? null} title="Staff without a passkey" hint="They need a setup code to sign in" />
        <Tile href="/admin/medicines" icon={PillIcon} value={counts?.medicines ?? null} title="Medicines clinicians can prescribe" hint="Switched on in the medicines list" />
      </div>
    </div>
  );
}
