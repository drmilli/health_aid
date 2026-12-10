"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { recordFilesApi, type ClinicalArtifact, type ConsultationRecord, type RecordFile } from "@health-aid/types";
import { Alert, cn, EmptyState, Spinner } from "@health-aid/ui";
import { ChatIcon, ChevronRight, DownloadIcon, EyeOffIcon, FileIcon, LockIcon, PhoneIcon, TrashIcon, VideoIcon } from "@/components/app/icons";
import { Badge, Body, Screen, secondaryButton, smallPrimary } from "@/components/app/kit";
import { ScreenHeader } from "@/components/app/screen-header";
import { useSession } from "@/features/auth";
import { specialtyFromApi } from "@/features/catalog/specialties";
import { ClinicalDocument } from "@/features/records/clinical-document";
import { downloadRecordFile } from "@/features/records/download";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const records = recordFilesApi(apiClient);
const PAGE = 50;
const day = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });

const modeInfo = { video: { label: "Video", icon: VideoIcon }, audio: { label: "Audio", icon: PhoneIcon }, chat: { label: "Chat", icon: ChatIcon } } as const;
const stateInfo: Record<ConsultationRecord["state"], { label: string; tone: "brand" | "success" | "muted" | "warning" }> = {
  queued: { label: "Waiting to start", tone: "warning" },
  waiting: { label: "Waiting to start", tone: "warning" },
  active: { label: "In progress", tone: "brand" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "muted" },
};
const fileKind: Record<RecordFile["content_type"], string> = { "application/pdf": "PDF document", "image/jpeg": "Photo", "image/png": "Image" };
const fileState: Partial<Record<RecordFile["status"], string>> = {
  uploading: "Uploading",
  quarantined: "Being checked for viruses",
  rejected: "Blocked: failed the safety check",
};

function size(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function allPages<T>(read: (offset: number) => Promise<{ items: T[]; limit: number }>): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const page = await read(offset);
    all.push(...page.items);
    if (page.items.length < page.limit) return all;
  }
}

/** Reviewed documents and files for one visit. Patients never see clinicians' drafts. */
async function visitContents(id: string) {
  const artifacts: ClinicalArtifact[] = [];
  const files: RecordFile[] = [];
  // Both lists page with the same offset; keep going while either returned a full page.
  for (let offset = 0; ; offset += PAGE) {
    const page = await records.consultation(id, offset);
    artifacts.push(...page.artifacts.items);
    files.push(...page.files.items);
    if (page.artifacts.items.length < page.artifacts.limit && page.files.items.length < page.files.limit) return { artifacts, files };
  }
}

function VisitDetail({ visit, userId }: { visit: ConsultationRecord; userId: string }) {
  const [contents, setContents] = useState<{ artifacts: ClinicalArtifact[]; files: RecordFile[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    visitContents(visit.id).then(
      (next) => { if (live) setContents(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, [visit.id]);

  async function download(file: RecordFile) {
    setBusy(file.id);
    setError(null);
    try {
      await downloadRecordFile(records.downloadPath(visit.id, file.id), `health-record-${file.created_at.slice(0, 10)}`);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  }

  async function remove(file: RecordFile) {
    if (!window.confirm("Delete this file from your record? This can't be undone.")) return;
    setBusy(file.id);
    setError(null);
    try {
      await records.delete(visit.id, file.id);
      setContents((current) => current && { ...current, files: current.files.filter((item) => item.id !== file.id) });
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(null);
    }
  }

  if (error && !contents) return <Alert tone="danger" className="mt-3">{error}</Alert>;
  if (!contents) return <div className="py-4"><Spinner size="sm" label="Loading this visit" /></div>;

  const { artifacts, files } = contents;
  return (
    <div className="mt-3 space-y-3">
      {error && <Alert tone="danger">{error}</Alert>}
      {artifacts.length === 0 && files.length === 0 && (
        <p className="rounded-2xl bg-surface-muted p-4 text-sm text-text-muted">
          {visit.state === "completed"
            ? "Nothing has been added yet. Your clinician's summary and any prescriptions appear here once they've reviewed them."
            : "Documents from this visit will appear here after your clinician reviews them."}
        </p>
      )}
      {artifacts.map((artifact) => <ClinicalDocument key={artifact.id} artifact={artifact} />)}
      {files.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted">Files</p>
          <ul className="space-y-2">
            {files.map((file) => {
              const pending = fileState[file.status];
              return (
                <li key={file.id} className="flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-border">
                  <FileIcon className="size-5 shrink-0 text-brand-700" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{fileKind[file.content_type]}</span>
                    <span className="block text-xs text-text-muted">
                      {file.uploaded_by === userId ? "Added by you" : "Added by your clinician"} · {size(file.bytes)}{pending ? ` · ${pending}` : ""}
                    </span>
                  </span>
                  {file.status === "clean" && (
                    <button type="button" disabled={busy === file.id} onClick={() => void download(file)} aria-label="Download file" className="grid size-9 place-items-center rounded-full text-brand-700 hover:bg-surface-muted disabled:opacity-50">
                      <DownloadIcon className="size-4" />
                    </button>
                  )}
                  {file.uploaded_by === userId && (
                    <button type="button" disabled={busy === file.id} onClick={() => void remove(file)} aria-label="Delete file" className="grid size-9 place-items-center rounded-full text-text-muted hover:bg-surface-muted hover:text-danger-600 disabled:opacity-50">
                      <TrashIcon className="size-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

export function RecordsScreen() {
  const { session } = useSession();
  const userId = session.status === "authenticated" ? session.user.id : "";
  const [visits, setVisits] = useState<ConsultationRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const retry = useCallback(() => {
    setError(null);
    allPages(records.timeline).then(setVisits, (caught) => setError(apiErrorMessage(caught)));
  }, []);

  useEffect(() => {
    let live = true;
    allPages(records.timeline).then(
      (next) => { if (live) setVisits(next); },
      (caught) => { if (live) setError(apiErrorMessage(caught)); },
    );
    return () => { live = false; };
  }, []);

  return (
    <Screen>
      <ScreenHeader title="Health records" backHref="/settings" />
      <Body>
        <p className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-900">
          <LockIcon className="mt-0.5 size-5 shrink-0" />
          Only you and the clinician who treated you can see these records. Notes appear after your clinician has reviewed them.
        </p>

        {error ? (
          <div className="space-y-3">
            <Alert tone="danger" title="Couldn't load your records">{error}</Alert>
            <button type="button" onClick={retry} className={`${secondaryButton} w-full`}>Try again</button>
          </div>
        ) : visits === null ? (
          <div className="grid place-items-center py-16"><Spinner label="Loading your records" /></div>
        ) : visits.length === 0 ? (
          <EmptyState
            title="No visits yet"
            description="After an online consultation, your visit summary, prescriptions and files will be kept here."
            action={<Link href="/search" className={smallPrimary}>Find a doctor</Link>}
          />
        ) : (
          <ol className="space-y-3">
            {visits.map((visit) => {
              const specialty = specialtyFromApi(visit.specialty);
              const Mode = modeInfo[visit.mode].icon;
              const expanded = open === visit.id;
              return (
                <li key={visit.id} className="rounded-3xl bg-surface p-4 ring-1 ring-border">
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : visit.id)} className="flex w-full items-start gap-3 text-left">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Mode className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-brand-900">{visit.providerName}</span>
                      <span className="block text-sm text-text-muted">{specialty?.name ?? visit.specialty} · {modeInfo[visit.mode].label} · {day.format(new Date(visit.createdAt))}</span>
                      <span className="mt-2 flex flex-wrap gap-1">
                        <Badge tone={stateInfo[visit.state].tone}>{stateInfo[visit.state].label}</Badge>
                        {specialty?.enhancedPrivacy && <Badge tone="violet"><EyeOffIcon className="size-3" />Extra privacy</Badge>}
                      </span>
                    </span>
                    <ChevronRight className={cn("mt-2 size-4 shrink-0 text-text-muted transition", expanded && "rotate-90")} />
                  </button>
                  {expanded && <VisitDetail visit={visit} userId={userId} />}
                </li>
              );
            })}
          </ol>
        )}
      </Body>
    </Screen>
  );
}
