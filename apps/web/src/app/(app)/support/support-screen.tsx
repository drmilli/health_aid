"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@health-aid/ui";
import { AlertIcon, ChatIcon, ChevronRight, SearchIcon, SendIcon, AssistantIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Field, Panel, Screen, inputClass, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useStore, type Ticket } from "@/features/commerce/store-provider";
import { dayParts } from "@/features/providers/format";
import { env } from "@/lib/env";

const faqs = [
  { q: "Is Health Aid an emergency service?", a: "No. If you or someone else needs urgent help, contact local emergency services or go to the nearest hospital." },
  { q: "How are doctors and partners verified?", a: "Providers and partners are listed only after their licences and documents are checked, and checks are repeated periodically. Every listing carries a verified badge." },
  { q: "Can the AI assistant diagnose me?", a: "No. It suggests which kind of specialist to see and helps you use the app. It never diagnoses or prescribes." },
  { q: "How do cancellations and refunds work?", a: "Each partner's cancellation and refund policy is shown before you pay. Refunds go back to your payment method or wallet, and you can track their status in Wallet." },
  { q: "Who can see my health records?", a: "You, and anyone you choose to share them with. Sharing is time-limited and you can revoke it at any time. Private care records stay private unless you share them individually." },
  { q: "Can I manage care for my family?", a: "Yes. Add family members under Family to book care, keep records and get reminders for them, with permission controls." },
];

const statusInfo: Record<Ticket["status"], { label: string; tone: "brand" | "warning" | "success" }> = {
  open: { label: "Open", tone: "brand" },
  awaiting_you: { label: "Needs your reply", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
};

function TicketThread({ ticket }: { ticket: Ticket }) {
  const { replyTicket } = useStore();
  const [draft, setDraft] = useState("");
  return (
    <div className="mt-3 rounded-2xl bg-surface-muted p-3">
      <ol className="space-y-2">
        {ticket.messages.map((message, index) => (
          <li key={index} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm", message.from === "you" ? "ml-auto bg-brand-600 text-white" : "bg-surface text-text ring-1 ring-border")}>{message.text}</li>
        ))}
      </ol>
      <form className="mt-3 flex gap-2" onSubmit={(event) => { event.preventDefault(); if (draft.trim()) { replyTicket(ticket.id, draft.trim()); setDraft(""); } }}>
        <label htmlFor={`reply-${ticket.id}`} className="sr-only">Reply</label>
        <input id={`reply-${ticket.id}`} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a reply" className="h-10 flex-1 rounded-full bg-surface px-4 text-sm outline-none ring-1 ring-border focus:ring-brand-300" />
        <button type="submit" aria-label="Send reply" className="grid size-10 place-items-center rounded-full bg-brand-600 text-white"><SendIcon className="size-4" /></button>
      </form>
    </div>
  );
}

export function SupportScreen({ topic }: { topic: string | null }) {
  const { tickets, openTicket } = useStore();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [category, setCategory] = useState(topic === "order" ? "Order" : "Booking");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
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

          {env.demoMode && (
            <Panel title="Your requests">
              {tickets.length === 0 ? <p className="text-sm text-text-muted">No support requests yet.</p> : (
                <ul className="space-y-3">
                  {tickets.map((ticket) => (
                    <li key={ticket.id} className="rounded-2xl ring-1 ring-border">
                      <button type="button" aria-expanded={expanded === ticket.id} onClick={() => setExpanded(expanded === ticket.id ? null : ticket.id)} className="flex w-full items-center gap-3 p-3 text-left">
                        <ChatIcon className="size-5 text-brand-500" />
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{ticket.subject}</span><span className="text-xs text-text-muted">{ticket.id} · updated {dayParts(ticket.updated).medium}</span></span>
                        <Badge tone={statusInfo[ticket.status].tone}>{statusInfo[ticket.status].label}</Badge>
                      </button>
                      {expanded === ticket.id && <div className="px-3 pb-3"><TicketThread ticket={ticket} /></div>}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Link href="/assistant" className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border hover:ring-brand-200">
            <AssistantIcon className="size-[22px] shrink-0 text-brand-700" />
            <span className="flex-1"><span className="block font-semibold text-brand-900">Ask the assistant</span><span className="block text-xs text-text-muted">Quick answers about using Health Aid</span></span>
          </Link>
          <Panel title="Contact support">
            {env.demoMode ? (
              sent ? (
                <p className="text-sm text-success-700">Request sent (sample). You&apos;ll see replies under Your requests.</p>
              ) : (
                <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (message.trim().length < 5) return; const ticket = openTicket(`${category}: ${message.trim().slice(0, 40)}`, message.trim()); setExpanded(ticket.id); setMessage(""); setSent(true); }}>
                  <ChoiceChips name="category" value={category} onChange={setCategory} options={["Booking", "Order", "Payment", "Account", "Complaint"].map((value) => ({ value, label: value }))} />
                  <Field label="Tell us what happened" hint="Don't include card numbers or passwords.">
                    <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={4} className={`${inputClass} h-auto py-3`} />
                  </Field>
                  {category === "Complaint" && <p className="text-xs text-text-muted">Complaints are escalated to a senior team member, and you&apos;ll get a reference to track it.</p>}
                  <button type="submit" disabled={message.trim().length < 5} className={`${smallPrimary} w-full`}>Send</button>
                </form>
              )
            ) : (
              <p className="text-sm text-text-muted">In-app support chat and ticketing are coming soon.</p>
            )}
          </Panel>
        </aside>
      </Body>
    </Screen>
  );
}
