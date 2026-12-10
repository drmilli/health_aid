"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@health-aid/types";
import { Alert, cn } from "@health-aid/ui";
import { SendIcon } from "@/components/app/icons";
import { apiErrorMessage } from "@/lib/api-errors";
import { telehealth } from "./consult";

const POLL_MS = 4000;
const time = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

async function allMessages(id: string): Promise<ChatMessage[]> {
  const all: ChatMessage[] = [];
  for (let offset = 0; offset < 2000; offset += 50) {
    const page = await telehealth.messages(id, offset);
    all.push(...page.items);
    if (page.items.length < page.limit) break;
  }
  return all;
}

/** Visit chat, stored by Health Aid (not the video provider). Text is always shown as plain text. */
export function VisitChat({ consultationId, userId, open, clinicianName, className }: { consultationId: string; userId: string; open: boolean; clinicianName: string; className?: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  // One ID per message, kept across retries so a repeated send never posts it twice.
  const [messageId, setMessageId] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    let live = true;
    const load = () => allMessages(consultationId).then((next) => { if (live) setMessages(next); }, () => { /* Try again on the next poll. */ });
    void load();
    const timer = open ? window.setInterval(load, POLL_MS) : undefined;
    return () => { live = false; window.clearInterval(timer); };
  }, [consultationId, open]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body) return;
    setSending(true);
    setError(null);
    try {
      const sent = await telehealth.sendMessage(consultationId, messageId, body);
      setMessages((current) => (current.some((item) => item.id === sent.id) ? current : [...current, sent]));
      setDraft("");
      setMessageId(crypto.randomUUID());
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={cn("flex min-h-0 flex-col rounded-3xl bg-surface ring-1 ring-border", className)}>
      <p className="border-b border-border px-4 py-3 text-sm font-semibold text-brand-900">Chat with {clinicianName}</p>
      <ol aria-live="polite" className="min-h-40 flex-1 space-y-2 overflow-y-auto p-4">
        {messages.length === 0 && <li className="text-center text-sm text-text-muted">{open ? "Messages you send appear here. Your clinician can see them once they join." : "No messages in this visit."}</li>}
        {messages.map((message) => {
          const mine = message.sender_user_id === userId;
          return (
            <li key={message.id} className={cn("max-w-[85%]", mine && "ml-auto")}>
              <p className={cn("whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm", mine ? "bg-brand-600 text-white" : "bg-surface-muted text-text")}>{message.body}</p>
              <p className={cn("mt-0.5 px-1 text-[11px] text-text-muted", mine && "text-right")}>{mine ? "You" : clinicianName} · {time.format(new Date(message.created_at))}</p>
            </li>
          );
        })}
        <li ref={end} aria-hidden="true" />
      </ol>
      {error && <Alert tone="danger" className="mx-4 mb-2">{error}</Alert>}
      {open && (
        <form className="flex gap-2 border-t border-border p-3" onSubmit={(event) => { event.preventDefault(); void send(); }}>
          <label htmlFor={`chat-${consultationId}`} className="sr-only">Message</label>
          <input id={`chat-${consultationId}`} value={draft} maxLength={4000} onChange={(event) => setDraft(event.target.value)} placeholder="Type a message" autoComplete="off" className="h-11 flex-1 rounded-full bg-surface-muted px-4 text-sm outline-none focus:ring-2 focus:ring-brand-300" />
          <button type="submit" disabled={sending || !draft.trim()} aria-label="Send message" className="grid size-11 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-50"><SendIcon className="size-4" /></button>
        </form>
      )}
    </div>
  );
}
