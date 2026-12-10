import type { Consultation, ConsultationMode } from "@health-aid/types";

export const stateLabel: Record<Consultation["state"], string> = {
  queued: "Waiting for you",
  waiting: "Accepted",
  active: "In progress",
  completed: "Ended",
  cancelled: "Cancelled",
};

export const modeLabel: Record<ConsultationMode, string> = { video: "Video", audio: "Audio only", chat: "Chat" };

const rtf = new Intl.RelativeTimeFormat("en-NG", { numeric: "auto" });

/** "3 minutes ago", for a timestamp and the current time. */
export function ago(iso: string, now: number): string {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  return Math.abs(minutes) < 60 ? rtf.format(minutes, "minute") : rtf.format(Math.round(minutes / 60), "hour");
}

export const time = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });
