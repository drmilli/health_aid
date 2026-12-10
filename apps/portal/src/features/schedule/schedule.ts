import type { ProviderService, ProviderSlot } from "@health-aid/types";

/** Lagos is UTC+1 all year (no daylight saving), so local times are written with +01:00. */
const ZONE = "Africa/Lagos";
const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** Today's date in Lagos, YYYY-MM-DD. */
export const lagosToday = () => dateParts.format(new Date());
export const lagosDateOf = (iso: string) => dateParts.format(new Date(iso));
/** Midnight at the start of a Lagos date, as an ISO timestamp. */
export const startOf = (date: string) => `${date}T00:00:00+01:00`;
export const at = (date: string, time: string) => `${date}T${time}:00+01:00`;

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
/** 0 = Sunday … 6 = Saturday. */
export const weekday = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
export const mondayOf = (date: string) => addDays(date, -((weekday(date) + 6) % 7));

export const time = new Intl.DateTimeFormat("en-NG", { hour: "numeric", minute: "2-digit", timeZone: ZONE });
export const dayTitle = new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
export const dayShort = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
export const formatDay = (date: string, format = dayShort) => format.format(new Date(`${date}T12:00:00Z`));

export const modeLabel: Record<ProviderService["mode"], string> = { telehealth: "Online", in_person: "In person" };

export const patientName = (slot: ProviderSlot) =>
  [slot.patientFirstName, slot.patientLastName].filter(Boolean).join(" ") || "A patient";

/** Start times every `minutes`, on the chosen weekdays, between two times of day (Lagos), from one date to another (inclusive). */
export function slotTimes(input: { from: string; to: string; weekdays: number[]; start: string; end: string; minutes: number }): string[] {
  const toMinutes = (value: string) => {
    const [h, m] = value.split(":").map(Number);
    return (h ?? 0) * 60 + (m ?? 0);
  };
  const first = toMinutes(input.start), last = toMinutes(input.end);
  const out: string[] = [];
  if (!input.from || !input.to || input.minutes <= 0 || last <= first) return out;
  for (let date = input.from, guard = 0; date <= input.to && guard < 400; date = addDays(date, 1), guard++) {
    if (!input.weekdays.includes(weekday(date))) continue;
    for (let t = first; t + input.minutes <= last; t += input.minutes) {
      const hh = String(Math.floor(t / 60)).padStart(2, "0"), mm = String(t % 60).padStart(2, "0");
      out.push(at(date, `${hh}:${mm}`));
    }
  }
  return out;
}
