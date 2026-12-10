"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ConsultationDetail, ConsultationMode, IntakeField } from "@health-aid/types";
import { Alert, Button, cn, Spinner } from "@health-aid/ui";
import { ChatIcon, ChevronLeft, VideoIcon } from "@health-aid/ui/icons";
import { useStaffSession } from "@/features/auth/staff-session";
import { FollowUps } from "@/features/visits/follow-ups";
import { PatientFiles } from "@/features/visits/patient-files";
import { VideoCall } from "@/features/visits/video-call";
import { VisitChat } from "@/features/visits/visit-chat";
import { VisitSummary } from "@/features/visits/visit-summary";
import { modeLabel, stateLabel } from "@/features/visits/visits";
import { api } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

function answerText(value: unknown): string {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === undefined || value === null || value === "") return "Not answered";
  return String(value);
}

/** One visit, for the assigned clinician: health answers, call, chat, files, summary, and the visit's steps. */
export function VisitScreen({ id }: { id: string }) {
  const { session } = useStaffSession();
  const userId = session.status === "authenticated" ? session.me.userId : "";
  const [visit, setVisit] = useState<ConsultationDetail | null>(null);
  const [fields, setFields] = useState<IntakeField[]>([]);
  const [view, setView] = useState<ConsultationMode | null>(null);
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const live = visit ? ["queued", "waiting", "active"].includes(visit.state) : true;
  const inRoom = visit?.state === "waiting" || visit?.state === "active";

  // Follow the visit (the patient may join, leave or cancel). Stops once it has ended.
  useEffect(() => {
    if (!live) return;
    let alive = true;
    const load = () =>
      api.telehealth.detail(id).then(
        (next) => { if (alive) setVisit((current) => (current && current.version === next.version && JSON.stringify(current.presence) === JSON.stringify(next.presence) ? current : next)); },
        () => { if (alive) setGone(true); },
      );
    void load();
    const timer = window.setInterval(load, 5000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [id, live]);

  const serviceId = visit?.serviceId;
  useEffect(() => {
    if (!serviceId) return;
    let alive = true;
    // Labels for the answers; the form the patient answered is the one named on the visit.
    api.telehealth.forms(serviceId).then((page) => { if (alive) setFields(page.items.flatMap((form) => form.fields)); }, () => undefined);
    return () => { alive = false; };
  }, [serviceId]);

  const mode = view ?? visit?.mode ?? "chat";
  // Let the patient see the clinician is here.
  useEffect(() => {
    if (!inRoom) return;
    const beat = () => api.telehealth.presence(id, "connected", mode).catch(() => undefined);
    void beat();
    const timer = window.setInterval(beat, 15_000);
    return () => {
      window.clearInterval(timer);
      void api.telehealth.presence(id, "disconnected", mode).catch(() => undefined);
    };
  }, [id, inRoom, mode]);

  async function step(action: "start" | "complete" | "cancel") {
    if (!visit) return;
    if (action === "complete" && !shared && !window.confirm("End the visit without sharing a summary with the patient? You won't be able to add one afterwards.")) return;
    if (action === "cancel" && !window.confirm("Cancel this visit? The patient will see it was cancelled.")) return;
    setBusy(true);
    setError(null);
    try {
      await api.telehealth.transition(visit.id, visit.version, action);
      if (action === "start") setVisit(await api.telehealth.detail(id));
      else setVisit({ ...visit, state: action === "complete" ? "completed" : "cancelled" });
    } catch (caught) {
      setError(apiErrorMessage(caught));
      api.telehealth.detail(id).then(setVisit, () => undefined);
    } finally {
      setBusy(false);
    }
  }

  const back = <Link href="/provider/visits" className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text"><ChevronLeft className="size-4" />Online visits</Link>;
  if (gone && !visit) return <div className="space-y-4">{back}<Alert tone="warning">This visit isn&apos;t available to you. It may have ended, or the patient withdrew consent.</Alert></div>;
  if (!visit) return <div className="grid place-items-center py-16"><Spinner label="Opening the visit" /></div>;

  const patientName = visit.patient ? `${visit.patient.firstName} ${visit.patient.lastName}`.trim() || null : null;
  const patientHere = visit.presence.some((item) => !item.self && item.fresh && item.connection === "connected");
  // In the form's question order; anything not on the form (an older version) after.
  const order = (key: string) => { const index = fields.findIndex((field) => field.id === key); return index === -1 ? fields.length : index; };
  const answers = Object.entries(visit.intakeAnswers).sort(([a], [b]) => order(a) - order(b));
  const media = visit.state === "active" && mode !== "chat";
  const label = (key: string) => fields.find((field) => field.id === key)?.label ?? key.replace(/_/g, " ");

  return (
    <div className="space-y-5">
      {back}
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">{patientName ?? "Online visit"}</h1>
          {patientName && <p className="text-sm text-text-muted">Online visit</p>}
        </div>
        <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-text ring-1 ring-border">{stateLabel[visit.state]}</span>
        <span className="text-sm text-text-muted">{modeLabel[visit.mode]}</span>
        {live && <span className={cn("ml-auto inline-flex items-center gap-1.5 text-sm", patientHere ? "text-success-700" : "text-text-muted")}><span className={cn("size-2 rounded-full", patientHere ? "bg-success-700" : "bg-border")} />{patientHere ? "Patient is here" : "Patient hasn't joined yet"}</span>}
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {!live && <Alert tone={visit.state === "completed" ? "success" : "warning"}>{visit.state === "completed" ? "This visit has ended." : "This visit was cancelled."}</Alert>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          {media && <VideoCall consultationId={visit.id} mode={mode === "audio" ? "audio" : "video"} onUseChat={() => setView("chat")} />}
          {inRoom && <VisitChat consultationId={visit.id} userId={userId} open={inRoom} patientName={patientName} className={media ? "h-[360px]" : "h-[460px]"} />}
          {live && (
            <div className="flex flex-wrap items-center gap-2">
              {visit.state === "waiting" && <Button onClick={() => void step("start")} loading={busy} disabled={busy}><VideoIcon className="size-4" />Start visit</Button>}
              {visit.state === "active" && <Button onClick={() => void step("complete")} loading={busy} disabled={busy}>End visit</Button>}
              {visit.state === "active" && visit.mode !== "chat" && (
                mode === "chat"
                  ? <Button variant="secondary" onClick={() => setView(visit.mode)}><VideoIcon className="size-4" />Back to {visit.mode === "audio" ? "the call" : "video"}</Button>
                  : <Button variant="secondary" onClick={() => setView("chat")}><ChatIcon className="size-4" />Chat only</Button>
              )}
              <button type="button" disabled={busy} onClick={() => void step("cancel")} className="ml-auto text-sm font-medium text-danger-600 hover:underline disabled:opacity-50">Cancel visit</button>
            </div>
          )}
          {visit.state === "waiting" && <p className="text-sm text-text-muted">Read the patient&apos;s answers, then start the visit. Starting opens the {visit.mode === "chat" ? "chat" : "call"} for both of you.</p>}
        </div>

        <aside className="space-y-5">
          <section className="rounded-2xl bg-surface p-4 ring-1 ring-border">
            <p className="text-sm font-semibold text-text">Health answers</p>
            {answers.length === 0 ? (
              <p className="mt-1 text-sm text-text-muted">No answers given.</p>
            ) : (
              <dl className="mt-3 space-y-3">
                {answers.map(([key, value]) => (
                  <div key={key}>
                    <dt className="text-xs text-text-muted">{label(key)}</dt>
                    <dd className="whitespace-pre-wrap break-words text-sm text-text">{answerText(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
          {live && <VisitSummary consultationId={visit.id} active={visit.state === "active"} onShared={setShared} />}
          {live && <FollowUps consultationId={visit.id} active={visit.state === "active"} />}
          {live && <PatientFiles consultationId={visit.id} open={inRoom} />}
        </aside>
      </div>
    </div>
  );
}
