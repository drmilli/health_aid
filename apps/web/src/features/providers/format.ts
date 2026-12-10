import { formatNaira } from "@health-aid/ui";
import type { ConsultFormat } from "./types";

export const formatLabels: Record<ConsultFormat, string> = {
  video: "Video",
  audio: "Audio",
  chat: "Chat",
  in_person: "In person",
};

/** Naira amount without trailing ".00", e.g. a wallet balance. */
export function moneyLabel(kobo: number): string {
  return formatNaira(kobo).replace(/\.00$/, "");
}

/** A price: "Free" when zero. */
export function feeLabel(kobo: number): string {
  return kobo === 0 ? "Free" : moneyLabel(kobo);
}

/** "Tue 14" style label for a YYYY-MM-DD date. */
export function dayParts(isoDate: string) {
  const date = new Date(`${isoDate}T12:00:00Z`);
  return {
    weekday: new Intl.DateTimeFormat("en-NG", { weekday: "short", timeZone: "UTC" }).format(date),
    day: new Intl.DateTimeFormat("en-NG", { day: "numeric", timeZone: "UTC" }).format(date),
    medium: new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(date),
    long: new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(date),
  };
}

export function timeLabel(time: string): string {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  return `${((hours + 11) % 12) + 1}:${String(minutes).padStart(2, "0")} ${suffix}`;
}
