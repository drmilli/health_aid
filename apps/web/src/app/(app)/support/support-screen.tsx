"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { isApiError, type SupportMessage, type SupportTicket } from "@health-aid/types";
import { Alert, cn, Spinner } from "@health-aid/ui";
import { AlertIcon, AssistantIcon, ChatIcon, ChevronRight, SearchIcon, SendIcon } from "@/components/app/icons";
import { Badge, Body, ChoiceChips, Field, Panel, Screen, inputClass, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const faqs = [
  { q: "Is Health Aid an emergency service?", a: "No. If you or someone else needs urgent help, contact local emergency services or go to the nearest hospital." },
  { q: "How are doctors and partners verified?", a: "Providers and partners are listed only after their licences and documents are checked, and checks are repeated periodically. Every listing carries a verified badge." },
  { q: "Can the AI assistant diagnose me?", a: "No. It suggests which kind of specialist to see and helps you use the app. It never diagnoses or prescribes." },
  { q: "How do cancellations and refunds work?", a: "Each partner's cancellation and refund policy is shown before you pay. Refunds go back to your payment method or wallet, and you can track their status in Wallet." },
  { q: "Who can see my health records?", a: "You, and anyone you choose to share them with. Sharing is time-limited and you can revoke it at any time. Private care records stay private unless you share them individually." },
];

type Category = SupportTicket["category"];
const categories: { value: Category; label: string }[] = [
  { value: "booking", label: "Booking" },
  { value: "payment", label: "Payment" },
  { value: "account", label: "Account" },
  { value: "technical", label: "Something's not working" },
  { value: "complaint", label: "Complaint" },
];
const categoryLabel = Object.fromEntries(categories.map((item) => [item.value, item.label])) as Record<Category, string>;

const stateInfo: Record<SupportTicket["state"], { label: string; tone: "brand" | "warning" | "success" | "muted" }> = {
  open: { label: "Waiting for support", tone: "brand" },
  in_progress: { label: "Being looked at", tone: "brand" },
  escalated: { label: "With a senior team member", tone: "warning" },
  resolved: { label: "Resolved", tone: "success" },
  closed: { label: "Closed", tone: "muted" },
};

const stamp = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
// Stored on the ticket for staff: shows the change came from the patient in the app.
const evidenceReference = "patient-app";

function supportError(error: unknown): string {
  if (isApiError(error) && error.code === "CONFLICT")
    return "This request has changed, or you already have 20 open requests. Refresh the page and try again.";
  return apiErrorMessage(error);
}

async function allMessages(ticketId: string): Promise<SupportMessage[]> {
  const all: SupportMessage[] = [];
  for (let offset = 0; ; offset += 50) {
    const page = await api.support.messages(ticketId, offset);
    all.push(...page.items);
    if (page.items.length < page.limit) return all;
  }
}

function TicketThread({ ticket, userId, onChanged }: { ticket: SupportTicket; userId: string; onChanged: (ticket: SupportTicket) => void }) {
  const [messages, setMessages] = useState<SupportMessage[] | null>(null);
  const [draft, setDraft] = useState("");
  // One key per reply, kept across retries so a repeated tap never sends it twice.
  const [replyKey, setReplyKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const finished = ticket.state === "resolved" || ticket.state === "closed";

  useEffect(() => {
    let live = true;
    allMessages(ticket.id).then(
      (all) => { if (live) setMessages(all); },
      (caught) => { if (live) setError(supportError(caught)); },
    );
    return () => { live = false; };
  }, [ticket.id]);

  async function reply() {
    const body = draft.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const message = await api.support.message(ticket.id, { requestKey: replyKey, body });
      setMessages((current) => [...(current ?? []), message]);
      setDraft("");
      setReplyKey(crypto.randomUUID());
    } catch (caught) {
      setError(supportError(caught));
    } finally {
      setBusy(false);
    }
  }

  async function act(action: "escalate" | "close" | "reopen") {
    setBusy(true);
    setError(null);
    try {
      onChanged(await api.support.action(ticket.id, { version: ticket.version, action, evidenceReference }));
    } catch (caught) {
      setError(supportError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-2xl bg-surface-muted p-3">
      {error && <Alert tone="danger">{error}</Alert>}
      {messages === null ? (
        !error && <Spinner size="sm" label="Loading messages" />
      ) : (
        <ol className="space-y-2">
          {messages.map((message) => {
            const mine = message.sender_id === userId;
            return (
              <li key={message.id} className={cn("max-w-[85%]", mine && "ml-auto")}>
                <p className={cn("whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm", mine ? "bg-brand-600 text-white" : "bg-surface text-text ring-1 ring-border")}>{message.body}</p>
                <p className={cn("mt-0.5 px-1 text-[11px] text-text-muted", mine && "text-right")}>{mine ? "You" : "Health Aid support"} · {stamp.format(new Date(message.created_at))}</p>
              </li>
            );
          })}
        </ol>
      )}

      {finished ? (
        <p className="text-xs text-text-muted">This request is {ticket.state}. Reopen it if you still need help.</p>
      ) : (
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); void reply(); }}>
          <label htmlFor={`reply-${ticket.id}`} className="sr-only">Reply</label>
          <input id={`reply-${ticket.id}`} value={draft} maxLength={4000} onChange={(event) => setDraft(event.target.value)} placeholder="Write a reply" className="h-10 flex-1 rounded-full bg-surface px-4 text-sm outline-none ring-1 ring-border focus:ring-brand-300" />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send reply" className="grid size-10 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-50"><SendIcon className="size-4" /></button>
        </form>
      )}

      <div className="flex flex-wrap gap-3 text-xs">
        {(ticket.state === "open" || ticket.state === "in_progress") && (
          <button type="button" disabled={busy} onClick={() => void act("escalate")} className="font-medium text-brand-700 hover:underline disabled:opacity-50">Ask for a senior team member</button>
        )}
        {ticket.state === "resolved" && (
          <button type="button" disabled={busy} onClick={() => void act("close")} className="font-medium text-brand-700 hover:underline disabled:opacity-50">Close request</button>
        )}
        {finished && (
          <button type="button" disabled={busy} onClick={() => void act("reopen")} className="font-medium text-brand-700 hover:underline disabled:opacity-50">Reopen</button>
        )}
      </div>
    </div>
  );
}

function ContactForm({ onCreated }: { onCreated: (ticket: SupportTicket) => void }) {
  const [category, setCategory] = useState<Category>("booking");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  // One key per request, kept across retries so a repeated tap never opens two requests.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const ready = subject.trim().length > 0 && message.trim().length >= 5;

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const ticket = await api.support.create({ requestKey, category, subject: subject.trim(), message: message.trim() });
      onCreated(ticket);
      setSubject("");
      setMessage("");
      setRequestKey(crypto.randomUUID());
      setSent(true);
    } catch (caught) {
      setError(supportError(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (ready) void send(); }}>
      {sent && <Alert tone="success">Request sent. Replies appear under Your requests, and we&apos;ll notify you when support answers.</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}
      <ChoiceChips name="category" value={category} onChange={(value) => { setCategory(value); setSent(false); }} options={categories} />
      <Field label="Subject">
        <input value={subject} maxLength={160} onChange={(event) => { setSubject(event.target.value); setSent(false); }} className={inputClass} />
      </Field>
      <Field label="Tell us what happened" hint="Don't include card numbers or passwords.">
        <textarea value={message} maxLength={4000} onChange={(event) => setMessage(event.target.value)} rows={4} className={`${inputClass} h-auto py-3`} />
      </Field>
      {category === "complaint" && <p className="text-xs text-text-muted">You can ask for a senior team member to take over, and track the request here.</p>}
      <button type="submit" disabled={busy || !ready} className={`${smallPrimary} w-full`}>{busy ? "Sending…" : "Send"}</button>
    </form>
  );
}

export function SupportScreen() {
  const { session } = useSession();
  const userId = session.status === "authenticated" ? session.user.id : "";
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [articles, setArticles] = useState<{ q: string; a: string }[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[] | null>(null);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const loadTickets = useCallback(
    () => api.support.list(0).then((page) => { setTicketsError(null); setTickets(page.items); }, (caught) => setTicketsError(supportError(caught))),
    [],
  );

  useEffect(() => {
    let live = true;
    api.support.list(0).then(
      (page) => { if (live) setTickets(page.items); },
      (caught) => { if (live) setTicketsError(supportError(caught)); },
    );
    api.support.help(0).then(
      (page) => { if (live) setArticles(page.items.map((item) => ({ q: item.title, a: item.body }))); },
      () => { /* The built-in questions still show. */ },
    );
    return () => { live = false; };
  }, []);

  const visible = [...articles, ...faqs].filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(query.toLowerCase()));

  function replaceTicket(ticket: SupportTicket) {
    setTickets((current) => current?.map((item) => (item.id === ticket.id ? ticket : item)) ?? [ticket]);
  }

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
              {visible.map((item) => (
                <li key={item.q}>
                  <button type="button" aria-expanded={open === item.q} onClick={() => setOpen(open === item.q ? null : item.q)} className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-sm font-medium">
                    {item.q}<ChevronRight className={cn("size-4 shrink-0 text-text-muted transition", open === item.q && "rotate-90")} />
                  </button>
                  {open === item.q && <p className="whitespace-pre-wrap pb-4 text-sm leading-relaxed text-text-muted">{item.a}</p>}
                </li>
              ))}
              {visible.length === 0 && <li className="py-4 text-sm text-text-muted">No matching questions. Send us a message instead.</li>}
            </ul>
          </Panel>

          <Panel title="Your requests">
            {ticketsError ? (
              <div className="space-y-3">
                <Alert tone="danger">{ticketsError}</Alert>
                <button type="button" onClick={() => void loadTickets()} className={secondaryButton}>Try again</button>
              </div>
            ) : tickets === null ? (
              <Spinner size="sm" label="Loading your requests" />
            ) : tickets.length === 0 ? (
              <p className="text-sm text-text-muted">No support requests yet.</p>
            ) : (
              <ul className="space-y-3">
                {tickets.map((ticket) => (
                  <li key={ticket.id} className="rounded-2xl ring-1 ring-border">
                    <button type="button" aria-expanded={expanded === ticket.id} onClick={() => setExpanded(expanded === ticket.id ? null : ticket.id)} className="flex w-full items-center gap-3 p-3 text-left">
                      <ChatIcon className="size-5 shrink-0 text-brand-500" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{ticket.subject}</span>
                        <span className="text-xs text-text-muted">{categoryLabel[ticket.category]} · {stamp.format(new Date(ticket.created_at))}</span>
                      </span>
                      <Badge tone={stateInfo[ticket.state].tone}>{stateInfo[ticket.state].label}</Badge>
                    </button>
                    {expanded === ticket.id && <div className="px-3 pb-3"><TicketThread ticket={ticket} userId={userId} onChanged={replaceTicket} /></div>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Link href="/assistant" className="flex items-center gap-3 rounded-3xl bg-surface p-5 ring-1 ring-border hover:ring-brand-200">
            <AssistantIcon className="size-[22px] shrink-0 text-brand-700" />
            <span className="flex-1"><span className="block font-semibold text-brand-900">Ask the assistant</span><span className="block text-xs text-text-muted">Quick answers about using Health Aid</span></span>
          </Link>
          <Panel title="Contact support">
            <ContactForm onCreated={(ticket) => { setTickets((current) => [ticket, ...(current ?? [])]); setExpanded(ticket.id); }} />
          </Panel>
        </aside>
      </Body>
    </Screen>
  );
}
