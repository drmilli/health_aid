"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@health-aid/ui";
import { AlertIcon, ChevronRight, SearchIcon, AssistantIcon } from "@/components/app/icons";
import { Body, Panel, Screen } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";

const faqs = [
  { q: "Is Health Aid an emergency service?", a: "No. If you or someone else needs urgent help, contact local emergency services or go to the nearest hospital." },
  { q: "How are doctors and partners verified?", a: "Providers and partners are listed only after their licences and documents are checked, and checks are repeated periodically. Every listing carries a verified badge." },
  { q: "Can the AI assistant diagnose me?", a: "No. It suggests which kind of specialist to see and helps you use the app. It never diagnoses or prescribes." },
  { q: "How do cancellations and refunds work?", a: "Each partner's cancellation and refund policy is shown before you pay. Refunds go back to your payment method or wallet, and you can track their status in Wallet." },
  { q: "Who can see my health records?", a: "You, and anyone you choose to share them with. Sharing is time-limited and you can revoke it at any time. Private care records stay private unless you share them individually." },
];

export function SupportScreen() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const visibleFaqs = faqs.filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <Screen wide>
      <ScreenHeader title="Help & support" backHref="/settings" />
      <Body className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6 lg:space-y-0">
        <div className="min-w-0 space-y-5">
          <div className="rounded-3xl bg-brand-900 p-6 text-white">
            <h2 className="text-xl font-semibold">How can we help?</h2>
            <label className="mt-4 flex h-12 items-center gap-3 rounded-full bg-white px-5 text-text">
              <SearchIcon className="size-5 text-text-muted" />
              <span className="sr-only">Search help articles</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search questions" className="h-11 w-full bg-transparent outline-none placeholder:text-text-muted" />
            </label>
          </div>

          <p className="flex items-start gap-3 rounded-2xl bg-red-50 p-4 text-sm text-red-800"><AlertIcon className="mt-0.5 size-5 shrink-0" />For a medical emergency, contact local emergency services or go to the nearest hospital. Support can&apos;t give medical advice.</p>

          <Panel title="Frequently asked questions">
            <ul className="divide-y divide-border">
              {visibleFaqs.map((item, index) => (
                <li key={item.q}>
                  <button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)} className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-sm font-medium">
                    {item.q}<ChevronRight className={cn("size-4 shrink-0 text-text-muted transition", open === index && "rotate-90")} />
                  </button>
                  {open === index && <p className="pb-4 text-sm leading-relaxed text-text-muted">{item.a}</p>}
                </li>
              ))}
              {visibleFaqs.length === 0 && <li className="py-4 text-sm text-text-muted">No matching questions. Send us a message instead.</li>}
            </ul>
          </Panel>

        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Link href="/assistant" className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border hover:ring-brand-200">
            <AssistantIcon className="size-[22px] shrink-0 text-brand-700" />
            <span className="flex-1"><span className="block font-semibold text-brand-900">Ask the assistant</span><span className="block text-xs text-text-muted">Quick answers about using Health Aid</span></span>
          </Link>
          <Panel title="Contact support">
            <p className="text-sm text-text-muted">In-app support chat and ticketing are coming soon.</p>
          </Panel>
        </aside>
      </Body>
    </Screen>
  );
}
