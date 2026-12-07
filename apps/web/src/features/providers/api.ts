import { bookingsApi, catalogueApi, directoryApi, type PublicProvider, type ServiceListing } from "@health-aid/types";
import { specialtyBySlug, specialtyFromApi } from "@/features/catalog/specialties";
import { apiClient } from "@/lib/api";
import { env } from "@/lib/env";
import { sampleProviderRecords } from "./sample-data";
import type { DaySlots, Provider } from "./types";

// Demo mode reads synthetic sample data; otherwise the live directory, catalogue and slots.

const directory = directoryApi(apiClient);
const catalogue = catalogueApi(apiClient);
const slots = bookingsApi(apiClient);

export const sampleProviders: Provider[] = sampleProviderRecords.map((record) => ({
  ...record,
  specialtyLabel: specialtyBySlug(record.specialty)?.name ?? record.specialty,
  source: "sample",
}));

/** Bookable services for one provider. Search finds them by name; results are then matched by ID. */
async function servicesFor(item: PublicProvider): Promise<ServiceListing[]> {
  const found: ServiceListing[] = [];
  for (let offset = 0; offset < 150; offset += 50) {
    const page = await catalogue.search({ q: item.displayName.slice(0, 100), offset });
    found.push(...page.items.filter((service) => service.provider_id === item.id));
    if (page.items.length < 50) break;
  }
  return found;
}

/** Telehealth first, then the lowest price. */
function primaryService(services: ServiceListing[]): ServiceListing | null {
  return [...services].sort((a, b) => Number(b.mode === "telehealth") - Number(a.mode === "telehealth") || a.price_minor - b.price_minor)[0] ?? null;
}

function formatsFor(service: ServiceListing): Provider["formats"] {
  if (service.mode === "in_person") return ["in_person"];
  const allowed = (service.allowed_modes ?? []).filter((mode) => mode !== "in_person");
  return allowed.length ? allowed : ["video"];
}

function fromDirectory(item: PublicProvider, service: ServiceListing | null = null): Provider {
  const known = specialtyFromApi(item.specialty);
  return {
    id: item.id,
    name: item.displayName,
    title: item.employmentType === "employed" ? "Health Aid clinician" : "Independent clinician",
    specialty: known?.slug ?? item.specialty,
    specialtyLabel: known?.name ?? item.specialty,
    facility: service?.partner_name ?? null,
    city: service?.city ?? null,
    photo: null,
    verified: item.verified,
    rating: service?.rating_count ? (service.rating_average ?? null) : null,
    reviewCount: service?.rating_count || null,
    yearsExperience: null,
    feeKobo: service ? service.price_minor : null,
    languages: item.languages,
    formats: service ? formatsFor(service) : [],
    about: item.biography,
    source: "directory",
    serviceId: service?.id ?? null,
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
  const all = env.demoMode ? sampleProviders : (await directory.providers()).items.map((item) => fromDirectory(item));
  return all.filter((provider) => matches(provider, query));
}

export async function getProvider(id: string): Promise<Provider | null> {
  if (env.demoMode) return sampleProviders.find((provider) => provider.id === id) ?? null;
  let item: PublicProvider;
  try {
    item = await directory.provider(id);
  } catch {
    return null;
  }
  // The profile still shows if the catalogue can't be reached; it just can't be booked.
  const service = await servicesFor(item).then(primaryService, () => null);
  return fromDirectory(item, service);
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

const lagosDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" });
const lagosTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Open slots for a live service, grouped by Lagos calendar day (at most `days` days). */
export async function serviceSlots(serviceId: string, days = 14): Promise<DaySlots[]> {
  const byDate = new Map<string, DaySlots>();
  for (let offset = 0; offset < 200; offset += 50) {
    const page = await slots.availability(serviceId, offset);
    for (const slot of page.items) {
      const start = new Date(slot.starts_at);
      const date = lagosDate.format(start);
      if (!byDate.has(date)) {
        if (byDate.size >= days) return [...byDate.values()];
        byDate.set(date, { date, times: [] });
      }
      byDate.get(date)!.times.push({ time: lagosTime.format(start), available: true, slotId: slot.id });
    }
    if (page.items.length < 50) break;
  }
  return [...byDate.values()];
}

/** Sample availability in demo mode; real open slots for live providers. */
export async function getAvailability(provider: Provider, days = 7): Promise<DaySlots[]> {
  if (provider.source !== "sample") {
    if (!provider.serviceId) return [];
    return serviceSlots(provider.serviceId).catch(() => []);
  }
  const seed = [...provider.id].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const today = lagosToday();
  return Array.from({ length: days }, (_, offset) => ({
    date: addDays(today, offset),
    times: TIMES.map((time, index) => ({ time, available: (seed + offset * 3 + index * 5) % 4 !== 0 })),
  }));
}
