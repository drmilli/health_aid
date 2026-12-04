"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn, EmptyState } from "@health-aid/ui";
import { InitialsAvatar } from "@/components/app/avatar";
import {
  CameraIcon,
  CameraOffIcon,
  ChatIcon,
  CheckIcon,
  ChevronLeft,
  MicIcon,
  MicOffIcon,
  PhoneOffIcon,
  SendIcon,
  ShieldCheck,
  XIcon,
} from "@/components/app/icons";
import { useSession } from "@/features/auth";
import { useBookings } from "@/features/bookings/bookings-provider";
import { sampleProviders } from "@/features/providers/api";
import { dayParts, formatLabels, timeLabel } from "@/features/providers/format";

type Phase = "waiting" | "live";
interface Message { from: "you" | "system"; text: string }

function Control({ label, onClick, active, danger, children }: { label: string; onClick: () => void; active?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={active} onClick={onClick}
      className={cn("grid size-13 place-items-center rounded-full transition", danger ? "bg-red-500 text-white hover:bg-red-600" : active ? "bg-white text-brand-900" : "bg-white/15 text-white hover:bg-white/25")}>
      {children}
    </button>
  );
}

export function ConsultRoom({ id }: { id: string }) {
  const router = useRouter();
  const { bookings } = useBookings();
  const { session } = useSession();
  const booking = bookings.find((item) => item.id === id);
  const provider = booking && sampleProviders.find((item) => item.id === booking.providerId);
  const myName = session.status === "authenticated" && session.user.profile ? session.user.profile.firstName : "You";

  const [phase, setPhase] = useState<Phase>("waiting");
  const [checks, setChecks] = useState({ camera: false, mic: false, network: false });
  const [mic, setMic] = useState(true);
  const [camera, setCamera] = useState(booking?.format === "video");
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [chatOpen, setChatOpen] = useState(booking?.format === "chat");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  if (!booking || !provider) {
    return (
      <div className="mx-auto max-w-3xl p-4 lg:p-10">
        <EmptyState title="Consultation not found" description="Sample bookings reset when you reload. Book again from Find care." action={<Link href="/bookings" className="text-sm font-medium text-brand-600">Back to bookings</Link>} />
      </div>
    );
  }

  const isChat = booking.format === "chat";
  const audioOnly = booking.format === "audio" || lowBandwidth;
  const day = dayParts(booking.date);

  function join() {
    setMessages([{ from: "system", text: `Preview session with ${provider!.name}. In the live product your clinician joins here.` }]);
    setPhase("live");
  }
  function send() {
    const text = draft.trim();
    if (!text) return;
    setMessages((current) => [...current, { from: "you", text }]);
    setDraft("");
  }
  function end() {
    router.push(`/consult/${booking!.id}/summary`);
  }

  if (phase === "waiting") {
    const allChecked = isChat || (checks.network && checks.mic && (booking.format !== "video" || checks.camera));
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-5 lg:px-10 lg:py-10">
        <div className="flex items-center gap-3">
          <Link href="/bookings" aria-label="Back" className="grid size-10 place-items-center rounded-full bg-surface shadow-sm"><ChevronLeft className="size-5" /></Link>
          <h1 className="flex-1 text-center text-lg font-semibold text-brand-900 lg:text-left lg:text-2xl">Waiting room</h1>
          <span className="size-10 lg:hidden" />
        </div>
        <div className="mt-6 overflow-hidden rounded-3xl bg-brand-900 p-6 text-center text-white">
          <div className="relative mx-auto size-28 overflow-hidden rounded-full ring-4 ring-white/20">
            {provider.photo ? <Image src={provider.photo} alt="" fill sizes="112px" className="object-cover object-top" /> : <InitialsAvatar name={provider.name} className="size-28" />}
          </div>
          <p className="mt-4 text-xl font-semibold">{provider.name}</p>
          <p className="text-sm text-white/70">{provider.specialtyLabel} · {formatLabels[booking.format]}</p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm"><span className="size-2 animate-pulse rounded-full bg-accent-400" />{day.medium} · {timeLabel(booking.time)}</p>
        </div>

        {!isChat && (
          <section className="mt-4 rounded-3xl bg-surface p-5 ring-1 ring-border">
            <h2 className="font-semibold text-brand-900">Check your setup</h2>
            <ul className="mt-3 space-y-2">
              {([["network", "Internet connection"], ["mic", "Microphone"], ...(booking.format === "video" ? [["camera", "Camera"]] : [])] as [keyof typeof checks, string][]).map(([key, label]) => (
                <li key={key}>
                  <button type="button" onClick={() => setChecks((current) => ({ ...current, [key]: true }))} className="flex w-full items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3 text-left text-sm">
                    <span className={cn("grid size-6 place-items-center rounded-full", checks[key] ? "bg-success-700 text-white" : "bg-border")}>{checks[key] && <CheckIcon className="size-3.5" />}</span>
                    <span className="flex-1 font-medium">{label}</span>
                    <span className="text-xs text-text-muted">{checks[key] ? "Ready" : "Tap to test"}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-text-muted">On a weak connection you can switch to audio-only at any time.</p>
          </section>
        )}

        <ul className="mt-4 space-y-2 text-sm">
          <li className="flex items-center gap-2 text-text-muted"><ShieldCheck className="size-4 text-success-700" />Encrypted session. Recording is off.</li>
          <li className="text-xs text-red-700">Not for emergencies. If you need urgent help, contact local emergency services.</li>
        </ul>

        <button type="button" onClick={join} disabled={!allChecked} className="mt-6 block w-full rounded-full bg-brand-600 py-4 font-semibold text-white shadow-lg shadow-brand-600/30 hover:bg-brand-700 disabled:opacity-50">
          {allChecked ? "Join consultation" : "Test your setup to join"}
        </button>
      </div>
    );
  }

  const chatPanel = (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="font-semibold text-brand-900">Secure chat</p>
        {!isChat && <button type="button" aria-label="Close chat" onClick={() => setChatOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-surface-muted"><XIcon className="size-4" /></button>}
      </div>
      <ol className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {messages.map((message, index) => (
          <li key={index} className={cn("max-w-[85%] rounded-2xl px-3.5 py-2 text-sm", message.from === "you" ? "ml-auto bg-brand-600 text-white" : "mx-auto bg-surface-muted text-center text-xs text-text-muted")}>{message.text}</li>
        ))}
      </ol>
      <form onSubmit={(event) => { event.preventDefault(); send(); }} className="flex gap-2 border-t border-border p-3">
        <label className="sr-only" htmlFor="consult-message">Message</label>
        <input id="consult-message" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type a message" className="h-11 flex-1 rounded-full bg-surface-muted px-4 text-sm outline-none focus:ring-2 focus:ring-brand-300" />
        <button type="submit" aria-label="Send" className="grid size-11 place-items-center rounded-full bg-brand-600 text-white"><SendIcon className="size-4" /></button>
      </form>
    </div>
  );

  if (isChat) {
    return (
      <div className="flex h-dvh flex-col lg:mx-auto lg:h-[calc(100dvh-2rem)] lg:max-w-3xl lg:py-6">
        <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3 lg:rounded-t-3xl">
          <div className="relative size-10 overflow-hidden rounded-full bg-brand-50">{provider.photo && <Image src={provider.photo} alt="" fill sizes="40px" className="object-cover object-top" />}</div>
          <div className="flex-1"><p className="font-semibold text-brand-900">{provider.name}</p><p className="text-xs text-success-700">Chat consultation</p></div>
          <button type="button" onClick={end} className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700">End</button>
        </div>
        <div className="min-h-0 flex-1 lg:overflow-hidden lg:rounded-b-3xl lg:ring-1 lg:ring-border">{chatPanel}</div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh bg-[#0b1f2e] text-white">
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="font-semibold">{provider.name}</p>
            <p className="text-xs text-white/60">{audioOnly ? "Audio" : "Video"} · Preview session</p>
          </div>
          <button type="button" onClick={() => setLowBandwidth((value) => !value)} aria-pressed={lowBandwidth} className={cn("rounded-full px-3 py-1.5 text-xs font-medium", lowBandwidth ? "bg-amber-400 text-amber-950" : "bg-white/10 text-white")}>
            {lowBandwidth ? "Low-bandwidth on" : "Low bandwidth"}
          </button>
        </div>

        <div className="relative mx-3 flex-1 overflow-hidden rounded-3xl bg-brand-900">
          {!audioOnly && provider.photo ? (
            <Image src={provider.photo} alt="" fill sizes="(min-width: 1024px) 70vw, 100vw" className="object-cover object-top opacity-90" />
          ) : (
            <div className="grid h-full place-items-center">
              <div className="text-center">
                <div className="relative mx-auto size-32 overflow-hidden rounded-full ring-8 ring-white/10">
                  {provider.photo ? <Image src={provider.photo} alt="" fill sizes="128px" className="object-cover object-top" /> : <InitialsAvatar name={provider.name} className="size-32" />}
                </div>
                <p className="mt-4 text-sm text-white/70">{lowBandwidth ? "Audio only to save data" : "Audio call"}</p>
              </div>
            </div>
          )}
          {!audioOnly && (
            <div className="absolute bottom-4 right-4 grid h-32 w-24 place-items-center overflow-hidden rounded-2xl bg-brand-800 ring-2 ring-white/20 lg:h-40 lg:w-32">
              {camera ? <InitialsAvatar name={myName} className="size-14" /> : <CameraOffIcon className="size-6 text-white/60" />}
              <span className="absolute bottom-1.5 left-2 text-[11px] text-white/80">You</span>
            </div>
          )}
          <span className="absolute left-4 top-4 rounded-full bg-black/30 px-3 py-1 text-xs backdrop-blur">Recording off</span>
        </div>

        <div className="flex items-center justify-center gap-3 px-4 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <Control label={mic ? "Mute microphone" : "Unmute microphone"} onClick={() => setMic((value) => !value)} active={!mic}>{mic ? <MicIcon className="size-5" /> : <MicOffIcon className="size-5" />}</Control>
          {booking.format === "video" && (
            <Control label={camera ? "Turn camera off" : "Turn camera on"} onClick={() => setCamera((value) => !value)} active={!camera}>{camera ? <CameraIcon className="size-5" /> : <CameraOffIcon className="size-5" />}</Control>
          )}
          <Control label="Chat" onClick={() => setChatOpen((value) => !value)} active={chatOpen}><ChatIcon className="size-5" /></Control>
          <Control label="End consultation" onClick={end} danger><PhoneOffIcon className="size-5" /></Control>
        </div>
      </div>
      {chatOpen && (
        <aside className="fixed inset-x-0 bottom-0 z-40 h-[60dvh] overflow-hidden rounded-t-3xl text-text shadow-2xl lg:static lg:h-auto lg:w-96 lg:rounded-none">{chatPanel}</aside>
      )}
    </div>
  );
}
