import { addDays, lagosToday } from "@/features/providers/api";
import type { DaySlots } from "@/features/providers/types";

/** Deterministic sample slots for preview services (real slots come from partner calendars). */
export function sampleSlots(seed: string, days = 7): DaySlots[] {
  const today = lagosToday();
  const hash = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const times = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
  return Array.from({ length: days }, (_, index) => ({
    date: addDays(today, index + 1),
    times: times.map((time, slot) => ({ time, available: (hash + index * 3 + slot * 5) % 7 !== 0 })),
  }));
}
