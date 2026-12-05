import { directoryApi, type PublicProvider } from "@health-aid/types";
import { specialties, specialtyBySlug } from "@/features/catalog/specialties";
import { apiClient } from "@/lib/api";
import { env } from "@/lib/env";
import { sampleProviderRecords } from "./sample-data";
import type { DaySlots, Provider } from "./types";

// Demo mode reads synthetic sample data; otherwise the live public directory.
// Availability and booking endpoints don't exist yet, so live providers have no slots.

const directory = directoryApi(apiClient);

export const sampleProviders: Provider[] = sampleProviderRecords.map((record) => ({
  ...record,
  specialtyLabel: specialtyBySlug(record.specialty)?.name ?? record.specialty,
  source: "sample",
}));

function fromDirectory(item: PublicProvider): Provider {
  const known = specialtyBySlug(item.specialty) ?? specialties.find((entry) => entry.name.toLowerCase() === item.specialty.toLowerCase());
  return {
    id: item.id,
    name: item.displayName,
    title: item.employmentType === "employed" ? "Health Aid clinician" : "Independent clinician",
    specialty: known?.slug ?? item.specialty,
    specialtyLabel: known?.name ?? item.specialty,
    facility: null,
    city: null,
    photo: null,
    verified: item.verified,
    rating: null,
    reviewCount: null,
    yearsExperience: null,
    feeKobo: null,
    languages: item.languages,
    formats: [],
    about: item.biography,
    source: "directory",
  };
}

export interface ProviderQuery {
  q?: string;
  specialty?: string;
}

function matches(provider: Provider, query: ProviderQuery): boolean {
  if (query.specialty) {
    const wanted = specialtyBySlug(query.specialty);
    const label = provider.specialtyLabel.toLowerCase();
    if (provider.specialty !== query.specialty && (!wanted || !label.includes(wanted.short.toLowerCase()))) return false;
  }
  const q = query.q?.trim().toLowerCase();
  if (!q) return true;
  return [provider.name, provider.title, provider.facility, provider.city, provider.specialtyLabel, specialtyBySlug(provider.specialty)?.medical, provider.about]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(q);
}

/** Throws ApiError when the live directory can't be reached. */
export async function listProviders(query: ProviderQuery = {}): Promise<Provider[]> {
  const all = env.demoMode ? sampleProviders : (await directory.providers()).items.map(fromDirectory);
  return all.filter((provider) => matches(provider, query));
}

export async function getProvider(id: string): Promise<Provider | null> {
  if (env.demoMode) return sampleProviders.find((provider) => provider.id === id) ?? null;
  try {
    return fromDirectory(await directory.provider(id));
  } catch {
    return null;
  }
}

/** Today's date in Lagos as YYYY-MM-DD. */
export function lagosToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const TIMES = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00"];

/** Sample availability in demo mode; empty for live providers until the bookings API exists. */
export async function getAvailability(provider: Provider, days = 7): Promise<DaySlots[]> {
  if (provider.source !== "sample") return [];
  const seed = [...provider.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const today = lagosToday();
  return Array.from({ length: days }, (_, offset) => ({
    date: addDays(today, offset),
    times: TIMES.map((time, index) => ({ time, available: (seed + offset * 3 + index * 5) % 4 !== 0 })),
  }));
}
