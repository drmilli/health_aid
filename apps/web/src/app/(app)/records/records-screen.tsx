"use client";

import Link from "next/link";
import { useState } from "react";
import { cn, EmptyState } from "@health-aid/ui";
import { ChevronRight, DownloadIcon, EyeOffIcon, FileIcon, PillIcon, ShareIcon, SyringeIcon, TrashIcon, UploadIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Field, Panel, Screen, Segmented, inputClass, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useStore } from "@/features/commerce/store-provider";
import { addDays, lagosToday } from "@/features/providers/api";
import { dayParts } from "@/features/providers/format";
import { prescriptions, results, vaccinations, visits } from "@/features/records/sample";
import { TrendChart } from "@/features/records/trend-chart";

export type RecordsTab = "visits" | "prescriptions" | "results" | "vaccinations" | "documents" | "sharing";

const tabs: { value: RecordsTab; label: string }[] = [
  { value: "visits", label: "Visits" },
  { value: "prescriptions", label: "Prescriptions" },
  { value: "results", label: "Results" },
  { value: "vaccinations", label: "Vaccinations" },
  { value: "documents", label: "Documents" },
  { value: "sharing", label: "Sharing" },
];

function Visits() {
  return (
    <ol className="space-y-3">
      {visits.map((visit) => (
        <li key={visit.id} className="rounded-3xl bg-surface p-4 ring-1 ring-border">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-brand-900">{visit.title}</p>
              <p className="text-sm text-text-muted">{visit.provider} · {dayParts(visit.date).medium}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-1">
              {visit.enhancedPrivacy && <Badge tone="violet"><EyeOffIcon className="size-3" />Private</Badge>}
              <Badge tone="muted">{visit.kind}</Badge>
            </div>
          </div>
          <p className="mt-3 rounded-2xl bg-surface-muted p-3 text-sm text-text">{visit.summary}</p>
        </li>
      ))}
    </ol>
  );
}

function Prescriptions() {
  return (
    <ul className="space-y-3">
      {prescriptions.map((rx) => (
        <li key={rx.id} className="rounded-3xl bg-surface p-4 ring-1 ring-border">
          <div className="flex items-center gap-3">
            <PillIcon className="size-[22px] shrink-0 text-brand-700" />
            <div className="flex-1">
              <p className="font-semibold text-brand-900">E-prescription · {dayParts(rx.date).medium}</p>
              <p className="text-sm text-text-muted">{rx.prescriber}</p>
            </div>
            <Badge tone={rx.status === "active" ? "success" : "muted"} className="capitalize">{rx.status}</Badge>
          </div>
          <ul className="mt-3 space-y-1 rounded-2xl bg-surface-muted p-3 text-sm">
            {rx.items.map((item) => <li key={item.name}><span className="font-medium">{item.name}</span> · <span className="text-text-muted">{item.instructions}</span></li>)}
          </ul>
          {rx.status === "active" && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/pharmacy" className={smallPrimary}>Order from pharmacy</Link>
              {rx.refillable && <span className="inline-flex items-center text-xs text-text-muted">Refill reminder on</span>}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function Results() {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {results.map((result) => {
        const latest = result.points.at(-1);
        const inRange = latest && result.unit ? latest.value >= result.range.low && latest.value <= result.range.high : true;
        return (
          <li key={result.id}>
            <Link href={result.status === "ready" ? `/records/results/${result.id}` : "#"} aria-disabled={result.status !== "ready"} className={cn("block h-full rounded-3xl bg-surface p-4 ring-1 ring-border", result.status === "ready" ? "hover:ring-brand-200" : "pointer-events-none opacity-70")}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-brand-900">{result.name}</p>
                  <p className="text-xs text-text-muted">{result.lab}{latest ? ` · ${dayParts(latest.date).medium}` : ""}</p>
                </div>
                {result.status === "processing" ? <Badge tone="warning">Processing</Badge> : result.kind === "imaging" ? <Badge tone="violet">Report</Badge> : <Badge tone={inRange ? "success" : "warning"}>{inRange ? "In range" : "Outside range"}</Badge>}
              </div>
              {latest && result.unit && <p className="mt-3 text-2xl font-semibold text-brand-900">{latest.value} <span className="text-sm font-normal text-text-muted">{result.unit}</span></p>}
              {result.points.length > 1 && <div className="mt-2"><TrendChart result={result} compact /></div>}
              {result.status === "processing" && <p className="mt-3 text-sm text-text-muted">We&apos;ll notify you when it&apos;s ready.</p>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Vaccinations() {
  const people = [...new Set(vaccinations.map((item) => item.person))];
  return (
    <div className="space-y-4">
      {people.map((person) => (
        <Panel key={person} title={person}>
          <ol className="space-y-2">
            {vaccinations.filter((item) => item.person === person).map((item) => (
              <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3">
                <span className={cn("grid size-9 place-items-center rounded-xl", item.date ? "bg-success-50 text-success-700" : "bg-amber-50 text-amber-700")}><SyringeIcon className="size-4" /></span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-text-muted">{item.dose}</p>
                </div>
                <span className="text-right text-xs">{item.date ? <span className="text-success-700">Given {dayParts(item.date).medium}</span> : <span className="font-medium text-amber-700">Due {dayParts(item.due!).medium}</span>}</span>
              </li>
            ))}
          </ol>
        </Panel>
      ))}
      <Link href="/wellness" className={secondaryButton}>Book a vaccination</Link>
    </div>
  );
}

function Documents() {
  const { documents, addDocument } = useStore();
  const [category, setCategory] = useState("Doctor's request");
  return (
    <div className="space-y-4">
      <Panel title="Upload a document">
        <ChoiceChips name="cat" value={category} onChange={setCategory} options={["Doctor's request", "Hospital letter", "Lab result", "Other"].map((value) => ({ value, label: value }))} />
        <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-brand-200 p-4 hover:bg-brand-50/50">
          <UploadIcon className="size-[22px] shrink-0 text-brand-700" />
          <span className="text-sm"><span className="block font-medium text-brand-900">Choose a photo or PDF</span><span className="block text-xs text-text-muted">Stays in this browser in the preview</span></span>
          <input type="file" accept="image/*,application/pdf" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) addDocument({ name: file.name, category, date: lagosToday() }); }} />
        </label>
      </Panel>
      {documents.length ? (
        <ul className="space-y-2">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-border">
              <FileIcon className="size-5 text-brand-500" />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{doc.name}</p><p className="text-xs text-text-muted">{doc.category} · {dayParts(doc.date).medium}</p></div>
            </li>
          ))}
        </ul>
      ) : <EmptyState title="No documents yet" description="Upload referral letters, discharge summaries or outside results." />}
    </div>
  );
}

function Sharing() {
  const { grants, addGrant, revokeGrant } = useStore();
  const [recipient, setRecipient] = useState("");
  const [scope, setScope] = useState("Results & prescriptions");
  const [days, setDays] = useState("7");
  return (
    <div className="space-y-4">
      <Panel title="Active access">
        {grants.length ? (
          <ul className="space-y-2">
            {grants.map((grant) => (
              <li key={grant.id} className="flex items-center gap-3 rounded-2xl bg-surface-muted p-3">
                <ShareIcon className="size-5 text-brand-500" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{grant.recipient}</p><p className="text-xs text-text-muted">{grant.scope} · until {dayParts(grant.expires).medium}</p></div>
                <button type="button" onClick={() => revokeGrant(grant.id)} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"><TrashIcon className="size-3.5" />Revoke</button>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-text-muted">No one has access to your records.</p>}
      </Panel>
      <Panel title="Share with a provider">
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (!recipient.trim()) return; addGrant({ recipient: recipient.trim(), scope, expires: addDays(lagosToday(), Number(days)) }); setRecipient(""); }}>
          <Field label="Provider or facility"><input value={recipient} onChange={(event) => setRecipient(event.target.value)} className={inputClass} placeholder="Search verified providers" /></Field>
          <div><p className="mb-2 text-sm font-medium">What to share</p><ChoiceChips name="scope" value={scope} onChange={setScope} options={["Results & prescriptions", "Visit summaries", "Everything except private records"].map((value) => ({ value, label: value }))} /></div>
          <div><p className="mb-2 text-sm font-medium">For how long</p><ChoiceChips name="days" value={days} onChange={setDays} options={[{ value: "1", label: "24 hours" }, { value: "7", label: "7 days" }, { value: "30", label: "30 days" }]} /></div>
          <p className="flex items-start gap-2 text-xs text-text-muted"><EyeOffIcon className="mt-0.5 size-3.5 shrink-0" />Private records (counselling, psychiatry, reproductive health) are never included unless you share them one by one.</p>
          <button type="submit" disabled={!recipient.trim()} className={smallPrimary}>Grant access</button>
        </form>
      </Panel>
    </div>
  );
}

export function RecordsScreen({ initialTab }: { initialTab: RecordsTab }) {
  const [tab, setTab] = useState<RecordsTab>(initialTab);
  return (
    <Screen wide>
      <ScreenHeader title="Health records" actions={<button type="button" disabled title="Export arrives in a later release" className={`${secondaryButton} opacity-60`}><DownloadIcon className="size-4" /><span className="hidden sm:inline">Export</span></button>} />
      <Body>
        <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
          {[
            { label: "Visits", value: visits.length, tab: "visits" as const },
            { label: "Prescriptions", value: prescriptions.length, tab: "prescriptions" as const },
            { label: "Results", value: results.length, tab: "results" as const },
          ].map((stat) => (
            <button key={stat.label} type="button" onClick={() => setTab(stat.tab)} className="rounded-3xl bg-surface p-4 text-left ring-1 ring-border hover:ring-brand-200 lg:col-span-2">
              <p className="text-2xl font-semibold text-brand-900">{stat.value}</p>
              <p className="flex items-center justify-between text-xs text-text-muted">{stat.label}<ChevronRight className="size-3.5" /></p>
            </button>
          ))}
        </div>
        <Segmented label="Record type" items={tabs} value={tab} onChange={setTab} />
        {tab === "visits" && <Visits />}
        {tab === "prescriptions" && <Prescriptions />}
        {tab === "results" && <Results />}
        {tab === "vaccinations" && <Vaccinations />}
        {tab === "documents" && <Documents />}
        {tab === "sharing" && <Sharing />}
        <p className="text-center text-xs text-text-muted">Sample records for the demo. Not real medical information.</p>
      </Body>
    </Screen>
  );
}
