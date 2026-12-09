"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { directoryApi, type ClinicalArtifact, type PublicPartner } from "@health-aid/types";
import { CalendarIcon, FileIcon, FlaskIcon, PillIcon, StethoscopeIcon, ArrowUpRight, ListIcon } from "@/components/app/icons";
import { smallPrimary } from "@/components/app/kit";
import { apiClient } from "@/lib/api";

type Kind = ClinicalArtifact["kind"];
type Icon = typeof FileIcon;

/** Plain-language titles for each kind of reviewed clinical document. */
export const documentTitle: Record<Kind, { title: string; icon: Icon }> = {
  summary: { title: "Visit summary", icon: StethoscopeIcon },
  note: { title: "Clinician's note", icon: FileIcon },
  care_plan: { title: "Care plan", icon: ListIcon },
  follow_up: { title: "Follow-up", icon: CalendarIcon },
  prescription: { title: "Prescription", icon: PillIcon },
  test_request: { title: "Tests requested", icon: FlaskIcon },
  referral: { title: "Referral", icon: ArrowUpRight },
};

const directory = directoryApi(apiClient);

/** The verified partner a referral names (public directory details only). */
function Referral({ id }: { id: string }) {
  const [partner, setPartner] = useState<PublicPartner | null>(null);
  useEffect(() => {
    if (!id) return;
    let live = true;
    directory.partner(id).then((next) => { if (live) setPartner(next); }, () => undefined);
    return () => { live = false; };
  }, [id]);
  if (!partner) return <p className="text-sm text-text-muted">Referred to a verified Health Aid partner.</p>;
  return (
    <div className="rounded-2xl bg-surface p-3 ring-1 ring-border">
      <p className="text-sm font-semibold text-text">{partner.name}</p>
      <p className="text-xs text-text-muted">{[partner.address, partner.city, partner.state].filter(Boolean).join(", ")}</p>
    </div>
  );
}

/** What the patient can do next with each kind of document. */
const nextStep: Partial<Record<Kind, { href: string; label: string }>> = {
  prescription: { href: "/pharmacy", label: "Order these medicines" },
  test_request: { href: "/labs", label: "Book a test" },
  follow_up: { href: "/search", label: "Book your follow-up" },
};

const when = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
const str = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);

interface Medicine { code?: string; name?: string; strength?: string; dose?: string; route?: string; frequency?: string; duration?: string; quantity?: number }

function Text({ children }: { children: string }) {
  return children ? <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">{children}</p> : null;
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-text">
      {items.map((item) => <li key={item}>{item}</li>)}
    </ul>
  );
}

function Body({ artifact }: { artifact: ClinicalArtifact }) {
  const c = artifact.content;
  switch (artifact.kind) {
    case "summary":
    case "note":
      return <Text>{str(c.text)}</Text>;
    case "care_plan":
      return (
        <>
          <p className="text-xs font-medium uppercase tracking-wide text-text-muted">Goals</p>
          <Bullets items={list(c.goals)} />
          <Text>{str(c.instructions)}</Text>
        </>
      );
    case "follow_up": {
      const at = Date.parse(str(c.scheduledAt));
      return (
        <>
          {!Number.isNaN(at) && <p className="text-sm font-medium text-brand-900">{when.format(at)}</p>}
          <Text>{str(c.instructions)}</Text>
        </>
      );
    }
    case "prescription": {
      const items = (Array.isArray(c.items) ? c.items : []) as Medicine[];
      const issuer = (c.issuer ?? null) as { display_name?: string } | null;
      return (
        <>
          <ul className="space-y-2">
            {items.map((item, index) => (
              <li key={`${item.code}-${index}`} className="rounded-2xl bg-surface p-3 ring-1 ring-border">
                <p className="text-sm font-semibold text-text">{[item.name ?? item.code, item.strength].filter(Boolean).join(" ")}</p>
                <p className="text-xs text-text-muted">{[item.dose, item.route, item.frequency, item.duration].filter(Boolean).join(" · ")}{item.quantity ? ` · Quantity ${item.quantity}` : ""}</p>
              </li>
            ))}
          </ul>
          <Text>{str(c.instructions)}</Text>
          {issuer?.display_name && <p className="text-xs text-text-muted">Prescribed by {issuer.display_name}</p>}
        </>
      );
    }
    case "test_request":
      return (
        <>
          <Bullets items={list(c.tests)} />
          <Text>{str(c.reason)}</Text>
        </>
      );
    case "referral":
      return (
        <>
          <Referral id={str(c.targetOrganizationId)} />
          <Text>{str(c.reason)}</Text>
        </>
      );
  }
}

export function ClinicalDocument({ artifact }: { artifact: ClinicalArtifact }) {
  const { title, icon: Icon } = documentTitle[artifact.kind];
  return (
    <article className="space-y-2 rounded-2xl bg-surface-muted p-4">
      <header className="flex items-center gap-2">
        <Icon className="size-4 shrink-0 text-brand-700" />
        <h4 className="flex-1 text-sm font-semibold text-brand-900">{title}</h4>
        {artifact.reviewed_at && <span className="text-[11px] text-text-muted">{when.format(new Date(artifact.reviewed_at))}</span>}
      </header>
      <Body artifact={artifact} />
      {nextStep[artifact.kind] && <Link href={nextStep[artifact.kind]!.href} className={`${smallPrimary} mt-1`}>{nextStep[artifact.kind]!.label}</Link>}
    </article>
  );
}
