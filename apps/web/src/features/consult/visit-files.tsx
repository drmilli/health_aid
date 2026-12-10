"use client";

import { useEffect, useRef, useState } from "react";
import { recordFilesApi, type RecordFile } from "@health-aid/types";
import { Alert } from "@health-aid/ui";
import { FileIcon, UploadIcon } from "@/components/app/icons";
import { secondaryButton } from "@/components/app/kit";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

const records = recordFilesApi(apiClient);
const MAX_BYTES = 10 * 1024 * 1024;
const TYPES = ["application/pdf", "image/jpeg", "image/png"];
const kind: Record<RecordFile["content_type"], string> = { "application/pdf": "PDF document", "image/jpeg": "Photo", "image/png": "Image" };
const state: Partial<Record<RecordFile["status"], string>> = { uploading: "Uploading", quarantined: "Being checked for viruses", clean: "Shared", rejected: "Blocked: failed the safety check" };

function base64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Photos or documents the patient shares with their clinician during the visit. They're kept in their records. */
export function VisitFiles({ consultationId, open }: { consultationId: string; open: boolean }) {
  const [files, setFiles] = useState<RecordFile[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    records.consultation(consultationId, 0).then((page) => { if (live) setFiles(page.files.items); }, () => { /* The list is optional. */ });
    return () => { live = false; };
  }, [consultationId]);

  async function upload(file: File) {
    setError(null);
    if (!TYPES.includes(file.type)) return setError("Choose a PDF, JPG or PNG file.");
    if (file.size > MAX_BYTES) return setError("Files can be up to 10 MB.");
    setBusy(true);
    try {
      const uploaded = await records.upload(consultationId, { idempotencyKey: crypto.randomUUID(), contentBase64: await base64(file) });
      setFiles((current) => [...current, uploaded]);
    } catch (caught) {
      setError(apiErrorMessage(caught));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  if (!open && files.length === 0) return null;
  return (
    <div className="space-y-3 rounded-3xl bg-surface p-4 ring-1 ring-border">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-brand-900">Photos &amp; documents</p>
        {open && (
          <>
            <input ref={input} type="file" accept=".pdf,image/jpeg,image/png" className="sr-only" id={`files-${consultationId}`} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); }} />
            <label htmlFor={`files-${consultationId}`} className={`${secondaryButton} cursor-pointer py-2 ${busy ? "pointer-events-none opacity-50" : ""}`}><UploadIcon className="size-4" />{busy ? "Uploading…" : "Share a file"}</label>
          </>
        )}
      </div>
      {open && <p className="text-xs text-text-muted">For example a photo of a rash, or a previous test result. Only you and your clinician can see it, and it&apos;s kept in your records.</p>}
      {error && <Alert tone="danger">{error}</Alert>}
      {files.length > 0 && (
        <ul className="space-y-2">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3 text-sm">
              <FileIcon className="size-4 shrink-0 text-brand-700" />
              <span className="flex-1">{kind[file.content_type]}</span>
              <span className="text-xs text-text-muted">{state[file.status] ?? file.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
