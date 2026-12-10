"use client";

import { useEffect, useState } from "react";
import type { RecordFile } from "@health-aid/types";
import { Alert } from "@health-aid/ui";
import { FileIcon } from "@health-aid/ui/icons";
import { tokenStore } from "@/features/auth/token-store";
import { api } from "@/lib/api";
import { env } from "@/lib/env";

const kind: Record<RecordFile["content_type"], string> = { "application/pdf": "PDF", "image/jpeg": "Photo", "image/png": "Image" };

async function open(consultationId: string, fileId: string) {
  // Fetched with the session token and shown from memory, so the file never sits behind a shareable URL.
  const url = `${env.apiBaseUrl}/records/consultations/${encodeURIComponent(consultationId)}/files/${encodeURIComponent(fileId)}`;
  const get = (token: string | null) => fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {}, credentials: "omit" });
  let response = await get(tokenStore.get());
  if (response.status === 401) response = await get(await tokenStore.refresh());
  if (!response.ok) throw new Error("download");
  const blob = URL.createObjectURL(await response.blob());
  window.open(blob, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(blob), 60_000);
}

/** Photos and documents the patient shared for this visit. */
export function PatientFiles({ consultationId, open: live }: { consultationId: string; open: boolean }) {
  const [files, setFiles] = useState<RecordFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!live) return;
    let alive = true;
    const load = () => api.records.consultation(consultationId, 0).then((page) => { if (alive) setFiles(page.files.items); }, () => { /* Next poll. */ });
    void load();
    const timer = window.setInterval(load, 10_000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [consultationId, live]);

  return (
    <section className="rounded-2xl bg-surface p-4 ring-1 ring-border">
      <p className="text-sm font-semibold text-text">Patient&apos;s files</p>
      {error && <Alert tone="danger" className="mt-2">{error}</Alert>}
      {files.length === 0 ? (
        <p className="mt-1 text-sm text-text-muted">None shared yet.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3 text-sm">
              <FileIcon className="size-4 shrink-0 text-brand-700" />
              <span className="flex-1">{kind[file.content_type]}</span>
              {file.status === "clean" ? (
                <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => { setError(null); open(consultationId, file.id).catch(() => setError("The file couldn't be opened. Try again.")); }}>Open</button>
              ) : (
                <span className="text-xs text-text-muted">{file.status === "rejected" ? "Blocked by the virus check" : "Being checked"}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
