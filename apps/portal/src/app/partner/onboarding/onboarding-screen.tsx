"use client";

import { useState } from "react";
import { cn } from "@health-aid/ui";
import { CheckIcon, FileIcon, UploadIcon } from "@health-aid/ui/icons";
import { Badge, Field, Panel, btn, input, type Tone } from "@/components/kit";

type DocStatus = "verified" | "in_review" | "missing" | "expiring";
const docTone: Record<DocStatus, { label: string; tone: Tone }> = {
  verified: { label: "Verified", tone: "success" },
  in_review: { label: "In review", tone: "warning" },
  missing: { label: "Missing", tone: "danger" },
  expiring: { label: "Expires in 28 days", tone: "danger" },
};

const steps = ["Organisation details", "Documents", "Services & prices", "Bank details", "Go live"];

export function OnboardingScreen() {
  const [docs, setDocs] = useState<{ name: string; status: DocStatus; file?: string }[]>([
    { name: "Business registration certificate", status: "verified" },
    { name: "Facility / laboratory licence", status: "expiring" },
    { name: "Accreditation certificate", status: "in_review" },
    { name: "Proof of address", status: "verified" },
    { name: "Indemnity insurance", status: "missing" },
  ]);
  const done = 3;

  return (
    <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
      <Panel title="Progress">
        <ol className="space-y-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-center gap-3 text-sm">
              <span className={cn("grid size-7 place-items-center rounded-full text-xs font-semibold", index < done ? "bg-success-700 text-white" : index === done ? "bg-brand-600 text-white" : "bg-surface-muted text-text-muted")}>{index < done ? <CheckIcon className="size-3.5" /> : index + 1}</span>
              <span className={index <= done ? "font-medium" : "text-text-muted"}>{step}</span>
            </li>
          ))}
        </ol>
      </Panel>
      <div className="space-y-6">
        <Panel title="Verification documents" action={<Badge tone="warning">2 actions needed</Badge>}>
          <ul className="divide-y divide-border">
            {docs.map((doc, index) => (
              <li key={doc.name} className="flex flex-wrap items-center gap-3 py-3">
                <FileIcon className="size-5 text-brand-500" />
                <span className="min-w-0 flex-1 text-sm"><span className="font-medium">{doc.name}</span>{doc.file && <span className="block text-xs text-text-muted">{doc.file}</span>}</span>
                <Badge tone={docTone[doc.status].tone}>{docTone[doc.status].label}</Badge>
                {(doc.status === "missing" || doc.status === "expiring") && (
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                    <UploadIcon className="size-3.5" />Upload
                    <input type="file" accept="application/pdf,image/*" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) setDocs((current) => current.map((item, i) => (i === index ? { ...item, status: "in_review", file: file.name } : item))); }} />
                  </label>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-text-muted">Licences are re-validated periodically. You&apos;ll be reminded 60 and 30 days before expiry.</p>
        </Panel>
        <Panel title="Organisation details">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Legal name"><input className={input} defaultValue="Demo Diagnostics Lab Ltd" /></Field>
            <Field label="Facility type"><input className={input} defaultValue="Laboratory" /></Field>
            <Field label="Address"><input className={input} defaultValue="Sample street, Yaba, Lagos" /></Field>
            <Field label="Opening hours"><input className={input} defaultValue="Mon–Sat · 7:00 AM – 6:00 PM" /></Field>
            <Field label="Accepted payments" hint="Patients pay through Health Aid; this shows on your profile."><input className={input} defaultValue="Card, bank transfer, mobile money" /></Field>
          </div>
          <button type="button" className={`${btn} mt-4`}>Save (preview)</button>
        </Panel>
      </div>
    </div>
  );
}
