"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { cn } from "@health-aid/ui";
import { AlertIcon, ChevronLeft, PlusIcon, SendIcon, AssistantIcon } from "@/components/app/icons";
import { useSession } from "@/features/auth";
import { AiOrb } from "@/features/assistant/ai-orb";
import { reply, starterPrompts, type AssistantReply } from "@/features/assistant/engine";
import { ai, AiConsentNeededError, liveReply } from "@/features/assistant/live";
import { env } from "@/lib/env";

type Message =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; reply: AssistantReply; live: boolean };

/**
 * "preview": pre-written example answers in the browser (demo mode, or the AI isn't switched on).
 * "consent": the AI is on but this patient hasn't opted in. "live": answers come from the AI API.
 */
type Mode = "checking" | "preview" | "consent" | "live";

function ConsentCard({ version, onDone }: { version: string; onDone: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  async function accept() {
    setSaving(true);
    setError(false);
    try {
      await ai.consent(version, true);
      onDone();
    } catch {
      setError(true);
      setSaving(false);
    }
  }
  return (
    <section aria-labelledby="ai-consent-title" className="mb-3 rounded-3xl bg-surface p-4 text-left text-sm ring-1 ring-border">
      <h2 id="ai-consent-title" className="font-semibold text-text">Turn on AI help?</h2>
      <p className="mt-1.5 leading-relaxed text-text-muted">
        To suggest the right kind of care, your message is sent to our AI service with contact details removed. It isn&apos;t saved, and it never replaces a clinician. You can turn this off any time.
      </p>
      {error && <p className="mt-2 text-danger-600">That didn&apos;t work. Please try again.</p>}
      <button type="button" onClick={() => void accept()} disabled={saving} className="mt-3 inline-flex h-10 items-center rounded-full bg-brand-900 px-4 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50">
        {saving ? "Turning on…" : "Turn on AI help"}
      </button>
    </section>
  );
}

function AssistantBubble({ data, live }: { data: AssistantReply; live: boolean }) {
  if (data.kind === "emergency") {
    return (
      <div role="alert" className="rounded-3xl rounded-tl-lg border border-danger-600/20 bg-danger-50 p-4 text-sm text-danger-600">
        <p className="flex items-center gap-1.5 font-semibold"><AlertIcon className="size-4" /> Get urgent help</p>
        <p className="mt-1.5 leading-relaxed">{data.text}</p>
      </div>
    );
  }
  return (
    <div className="rounded-3xl rounded-tl-lg bg-surface p-4 text-sm text-text ring-1 ring-border">
      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-600">
        <AssistantIcon className="size-3.5" /> {live ? "AI suggestion" : "Example answer"} · Not a diagnosis
      </p>
      <p className="mt-1.5 leading-relaxed">{data.text}</p>
      {"suggestions" in data && data.suggestions.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {data.suggestions.map((item) => (
            <li key={item.slug}>
              <Link href={`/search?specialty=${item.slug}`} className="inline-block rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100">
                Find {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data.kind === "info" && data.links && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {data.links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-block rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-700 hover:bg-brand-100">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AssistantScreen() {
  const { session } = useSession();
  const firstName = session.status === "authenticated" ? session.user.profile?.firstName : undefined;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const signedIn = session.status === "authenticated";
  const [mode, setMode] = useState<Mode>(env.demoMode ? "preview" : "checking");
  const [consentVersion, setConsentVersion] = useState<string | null>(null);

  useEffect(() => {
    if (env.demoMode || !signedIn) return;
    let cancelled = false;
    ai.status().then(
      (status) => {
        if (cancelled) return;
        setConsentVersion(status.consentVersion);
        setMode(!status.available ? "preview" : status.consented ? "live" : "consent");
      },
      () => !cancelled && setMode("preview"),
    );
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  function send(text: string) {
    const value = text.trim();
    if (!value || thinking) return;
    setMessages((current) => [...current, { id: nextId.current++, role: "user", text: value }]);
    setDraft("");
    setThinking(true);
    const add = (answer: AssistantReply, live: boolean) => {
      setMessages((current) => [...current, { id: nextId.current++, role: "assistant", reply: answer, live }]);
      setThinking(false);
    };
    if (mode !== "live") {
      window.setTimeout(() => add(reply(value), false), 700);
      return;
    }
    liveReply(value).then(
      (answer) => add(answer, true),
      (error) => {
        if (error instanceof AiConsentNeededError) setMode("consent");
        // Fall back to the example answer, clearly labelled, rather than leaving the question unanswered.
        add(reply(value), false);
      },
    );
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    send(draft);
  }

  const empty = messages.length === 0;

  return (
    <div className="relative flex min-h-[calc(100dvh-28px)] flex-col overflow-hidden bg-surface-muted">

      <header className="relative z-10 flex h-16 items-center gap-3 px-4 lg:px-8">
        <Link href="/dashboard" aria-label="Back" className="grid size-11 place-items-center rounded-full bg-surface ring-1 ring-border hover:bg-surface-muted lg:hidden">
          <ChevronLeft className="size-5" />
        </Link>
        <h1 className="flex-1 text-center text-lg font-semibold text-brand-900 lg:text-left">Assistant</h1>
        <button
          type="button"
          onClick={() => setMessages([])}
          aria-label="New conversation"
          className="grid size-11 place-items-center rounded-full bg-surface ring-1 ring-border hover:bg-surface-muted"
        >
          <PlusIcon className="size-5" />
        </button>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col px-4">
        {empty ? (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <AiOrb />
            <p className="mt-6 max-w-md text-[28px] font-semibold leading-tight tracking-tight text-text sm:text-4xl">
              {firstName ? `Hi ${firstName}, how` : "How"} can I{" "}
              help you today?
            </p>
            <p className="mt-3 max-w-md text-sm text-text-muted">
              Describe how you feel and I&apos;ll suggest which kind of specialist to see. I don&apos;t diagnose or prescribe.
            </p>
          </div>
        ) : (
          <ol aria-live="polite" className="flex-1 space-y-4 py-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <li key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-3xl rounded-br-lg bg-brand-600 px-4 py-3 text-sm text-white shadow-sm">{message.text}</p>
                </li>
              ) : (
                <li key={message.id} className="flex items-start gap-2.5">
                  <AiOrb size="sm" className="mt-1" />
                  <div className="max-w-[85%]">
                    <AssistantBubble data={message.reply} live={message.live} />
                  </div>
                </li>
              ),
            )}
            {thinking && (
              <li className="flex items-center gap-2.5">
                <AiOrb size="sm" />
                <span className="flex gap-1 rounded-full bg-surface px-4 py-3 ring-1 ring-border" aria-label="Assistant is typing">
                  {[0, 150, 300].map((delay) => (
                    <span key={delay} className="size-1.5 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: `${delay}ms` }} />
                  ))}
                </span>
              </li>
            )}
            <div ref={endRef} />
          </ol>
        )}

        <div className="sticky bottom-0 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-2">
          {mode === "consent" && consentVersion && <ConsentCard version={consentVersion} onDone={() => setMode("live")} />}
          {empty && (
            <ul className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:flex-wrap sm:justify-center">
              {starterPrompts.map((prompt) => (
                <li key={prompt} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => send(prompt)}
                    className="rounded-full bg-surface px-4 py-2 text-sm text-text ring-1 ring-border hover:ring-brand-300"
                  >
                    {prompt}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={onSubmit} className="rounded-[28px] bg-surface p-1.5 ring-1 ring-border">
            <div className="flex items-center justify-between px-3 pb-1.5 pt-1 text-[11px] text-text-muted">
              {mode === "live" ? (
                <>
                  <span>AI suggestions · contact details removed</span>
                  <span>Nothing you type is stored</span>
                </>
              ) : (
                <>
                  <span>Example answers, written in advance</span>
                  <span>Nothing you type is sent or stored</span>
                </>
              )}
            </div>
            <div className="flex items-end gap-2 rounded-[22px] bg-white p-2">
              <label htmlFor="assistant-input" className="sr-only">Message the assistant</label>
              <AssistantIcon className="mb-2.5 ml-2 size-5 shrink-0 text-brand-500" />
              <textarea
                id="assistant-input"
                rows={1}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    send(draft);
                  }
                }}
                placeholder="Ask anything…"
                className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base outline-none placeholder:text-text-muted"
              />
              <button
                type="submit"
                aria-label="Send"
                disabled={!draft.trim() || thinking}
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full text-white transition",
                  draft.trim() ? "bg-brand-900 hover:bg-brand-700" : "bg-brand-200",
                )}
              >
                <SendIcon className="size-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
