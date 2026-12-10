"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Consultation, ConsultationMode } from "@health-aid/types";
import { Alert, cn, Spinner } from "@health-aid/ui";
import { CheckIcon, ChatIcon, ClockIcon, PhoneOffIcon, VideoIcon } from "@/components/app/icons";
import { secondaryButton, smallPrimary } from "@/components/app/kit";
import { apiErrorMessage } from "@/lib/api-errors";
import { live, telehealth, visitState } from "./consult";
import { VideoCall } from "./video-call";
import { VisitChat } from "./visit-chat";
import { VisitFiles } from "./visit-files";

const STATE_POLL_MS = 5000;
const PRESENCE_MS = 15_000;

export function VisitRoom({ initial, clinicianName, userId }: { initial: Consultation; clinicianName: string; userId: string }) {
  const [visit, setVisit] = useState(initial);
  // The patient can drop to chat at any time, e.g. on a poor connection.
  const [view, setView] = useState<ConsultationMode>(initial.mode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = live(visit.state);
  const inRoom = visit.state === "waiting" || visit.state === "active";

  // Follow the visit as the clinician accepts, starts and ends it.
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const timer = window.setInterval(() => {
      telehealth.detail(visit.id).then((next) => { if (alive) setVisit((current) => (next.version !== current.version ? next : current)); }, () => { /* Try again on the next poll. */ });
    }, STATE_POLL_MS);
    return () => { alive = false; window.clearInterval(timer); };
  }, [visit.id, open]);

  // Let the clinician see the patient is here (advisory only).
  useEffect(() => {
    if (!inRoom) return;
    const beat = () => telehealth.presence(visit.id, "connected", view).catch(() => undefined);
    void beat();
    const timer = window.setInterval(beat, PRESENCE_MS);
    return () => {
      window.clearInterval(timer);
      void telehealth.presence(visit.id, "disconnected", view).catch(() => undefined);
    };
  }, [visit.id, inRoom, view]);

  async function cancel() {
    if (!window.confirm(visit.state === "active" ? "End this visit for both of you?" : "Cancel this visit?")) return;
    setBusy(true);
    setError(null);
    try {
      setVisit(await telehealth.transition(visit.id, visit.version, "cancel"));
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const status = visitState[visit.state];
  const media = visit.state === "active" && view !== "chat";
  return (
    <div className="space-y-4">
      {visit.state !== "active" && (
        <div className={cn("flex items-start gap-3 rounded-3xl p-5", open ? "bg-brand-50" : visit.state === "completed" ? "bg-success-50" : "bg-surface-muted")}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface text-brand-700">
            {open ? <ClockIcon className="size-5" /> : visit.state === "completed" ? <CheckIcon className="size-5 text-success-700" /> : <PhoneOffIcon className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-brand-900">{status.title}</p>
            <p className="text-sm text-text-muted">{status.detail}</p>
            {open && <div className="mt-2"><Spinner size="sm" label="Checking for updates" /></div>}
            {visit.state === "completed" && <Link href="/records" className={`${smallPrimary} mt-3`}>Go to health records</Link>}
            {visit.state === "cancelled" && <Link href="/search" className={`${secondaryButton} mt-3`}>Find care</Link>}
          </div>
        </div>
      )}

      <div className={cn("grid gap-4", media && "lg:grid-cols-[minmax(0,1fr)_340px]")}>
        {media && <VideoCall consultationId={visit.id} mode={view === "audio" ? "audio" : "video"} onUseChat={() => setView("chat")} />}
        <div className="space-y-4">
          {/* Chat opens once the clinician accepts the visit. */}
          {visit.state !== "queued" && <VisitChat consultationId={visit.id} userId={userId} open={inRoom} clinicianName={clinicianName} className={media ? "h-[420px]" : "h-[480px]"} />}
          <VisitFiles consultationId={visit.id} open={inRoom} />
        </div>
      </div>

      {error && <Alert tone="danger">{error}</Alert>}
      {open && (
        <div className="flex flex-wrap items-center gap-3">
          {visit.state === "active" && visit.mode !== "chat" && (
            view === "chat"
              ? <button type="button" onClick={() => setView(visit.mode)} className={secondaryButton}><VideoIcon className="size-4" />Back to {visit.mode === "audio" ? "the call" : "video"}</button>
              : <button type="button" onClick={() => setView("chat")} className={secondaryButton}><ChatIcon className="size-4" />Switch to chat</button>
          )}
          <button type="button" disabled={busy} onClick={() => void cancel()} className="text-sm font-medium text-red-700 hover:underline disabled:opacity-50">
            {visit.state === "active" ? "End visit" : "Cancel visit"}
          </button>
        </div>
      )}
    </div>
  );
}
