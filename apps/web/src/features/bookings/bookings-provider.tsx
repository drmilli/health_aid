"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { bookingsApi, catalogueApi, isApiError, type BookingDetail, type ServiceListing } from "@health-aid/types";
import { useSession } from "@/features/auth";
import { specialtyFromApi } from "@/features/catalog/specialties";
import { addDays, lagosToday, sampleProviders } from "@/features/providers/api";
import type { ConsultFormat } from "@/features/providers/types";
import { apiClient } from "@/lib/api";
import { env } from "@/lib/env";

export interface BookingProvider {
  name: string;
  specialtyLabel: string;
  photo: string | null;
}

export interface Booking {
  id: string;
  providerId: string;
  /** Snapshot for display, so screens don't need to look the provider up again. */
  provider: BookingProvider;
  date: string;
  time: string;
  format: ConsultFormat;
  status: "upcoming" | "completed" | "cancelled";
  /** Who the consultation is for (self or a dependant). */
  forName?: string;
  reason?: string;
  reviewed?: boolean;
  /** Live bookings only: needed for cancel and reschedule. */
  live?: { version: number; serviceId: string; priceKobo: number };
}

export interface NewBooking {
  providerId: string;
  provider: BookingProvider;
  date: string;
  time: string;
  format: ConsultFormat;
  forName?: string;
  reason?: string;
  /** Live bookings: the exact slot to reserve. */
  slotId?: string;
}

/** Raised when a live slot needs payment, which isn't available online yet. */
export class PaymentRequiredError extends Error {
  constructor() {
    super("Online payment isn't available yet");
    this.name = "PaymentRequiredError";
  }
}

interface BookingsContextValue {
  bookings: Booking[];
  /** Live mode: true until the first load finishes. */
  loading: boolean;
  /** Live mode: the last load failed. */
  loadFailed: boolean;
  reload: () => Promise<void>;
  addBooking: (booking: NewBooking) => Promise<Booking>;
  cancelBooking: (id: string) => Promise<void>;
  reschedule: (id: string, date: string, time: string, slotId?: string) => Promise<void>;
  markReviewed: (id: string) => void;
}

const BookingsContext = createContext<BookingsContextValue | null>(null);

const bookingsClient = bookingsApi(apiClient);
const catalogue = catalogueApi(apiClient);

function sampleProvider(providerId: string): BookingProvider {
  const provider = sampleProviders.find((item) => item.id === providerId);
  return { name: provider?.name ?? "Clinician", specialtyLabel: provider?.specialtyLabel ?? "Consultation", photo: provider?.photo ?? null };
}

/** Synthetic starter bookings so the demo has something to show. */
function sampleBookings(): Booking[] {
  if (!env.demoMode) return [];
  const today = lagosToday();
  return [
    { id: "sample-1", providerId: "p1", provider: sampleProvider("p1"), date: addDays(today, 2), time: "10:00", format: "video", status: "upcoming" },
    { id: "sample-2", providerId: "p4", provider: sampleProvider("p4"), date: addDays(today, -12), time: "15:00", format: "chat", status: "completed" },
  ];
}

const lagosDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" });
const lagosTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

function specialtyLabel(value: string): string {
  return specialtyFromApi(value)?.name ?? value;
}

function fromApi(item: BookingDetail, service: ServiceListing | undefined): Booking | null {
  const start = new Date(item.starts_at);
  const ended = new Date(item.ends_at).getTime() < Date.now();
  const holdOpen = item.status === "held" && new Date(item.hold_expires_at).getTime() > Date.now();
  // An unconfirmed hold that has lapsed never became a booking, so it isn't shown.
  if (item.status === "expired" || (item.status === "held" && !holdOpen)) return null;
  const status: Booking["status"] = item.status === "cancelled" ? "cancelled" : ended ? "completed" : "upcoming";
  return {
    id: item.id,
    providerId: service?.provider_id ?? "",
    provider: {
      name: service?.provider_name ?? "Your clinician",
      specialtyLabel: service ? specialtyLabel(service.specialty) : "Consultation",
      photo: null,
    },
    date: lagosDate.format(start),
    time: lagosTime.format(start),
    format: service?.mode === "in_person" ? "in_person" : "video",
    status,
    live: { version: item.version, serviceId: item.service_id, priceKobo: item.price_minor },
  };
}

/** Every page of the patient's own bookings, with service details for display. */
async function loadLive(): Promise<Booking[]> {
  const rows: BookingDetail[] = [];
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await bookingsClient.mine(offset);
    rows.push(...page.items);
    if (page.items.length < 50) break;
  }
  const ids = [...new Set(rows.map((row) => row.service_id))];
  // A service that is no longer listed still shows its booking, with generic labels.
  const services = new Map(
    (await Promise.all(ids.map((id) => catalogue.service(id).catch(() => undefined)))).filter(Boolean).map((service) => [service!.id, service!]),
  );
  return rows.map((row) => fromApi(row, services.get(row.service_id))).filter((row): row is Booking => row !== null);
}

/**
 * Consultation bookings. Demo mode keeps synthetic bookings in memory for the session.
 * Otherwise bookings come from the bookings API: a slot is held, then confirmed. The API only
 * confirms free bookings until verified payment is built, so paid slots raise PaymentRequiredError.
 */
export function BookingsProvider({ children }: { children: ReactNode }) {
  const { session } = useSession();
  const live = !env.demoMode;
  const signedIn = session.status === "authenticated";
  const [stored, setBookings] = useState<Booking[]>(sampleBookings);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // Live bookings belong to the signed-in patient; nothing shows while signed out.
  const bookings = useMemo(() => (live && !signedIn ? [] : stored), [live, signedIn, stored]);
  const loading = live && (session.status === "loading" || (signedIn && !loaded));

  const reload = useCallback(async () => {
    if (!live) return;
    try {
      setBookings(await loadLive());
      setLoadFailed(false);
    } catch {
      setLoadFailed(true);
    } finally {
      setLoaded(true);
    }
  }, [live]);

  useEffect(() => {
    if (!live || !signedIn) return;
    let cancelled = false;
    loadLive().then(
      (rows) => {
        if (cancelled) return;
        setBookings(rows);
        setLoadFailed(false);
        setLoaded(true);
      },
      () => {
        if (cancelled) return;
        setLoadFailed(true);
        setLoaded(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [live, signedIn]);

  const addBooking = useCallback(
    async (input: NewBooking) => {
      if (!live) {
        const { providerId, provider, date, time, format, forName, reason } = input;
        const booking: Booking = { providerId, provider, date, time, format, forName, reason, id: crypto.randomUUID(), status: "upcoming" };
        setBookings((current) => [booking, ...current]);
        return booking;
      }
      if (!input.slotId) throw new Error("A slot is required");
      const held = await bookingsClient.hold(input.slotId, crypto.randomUUID());
      if (held.price_minor > 0) {
        // Release the slot straight away rather than leaving it held until it expires.
        await bookingsClient.cancel(held.id, held.version).catch(() => undefined);
        throw new PaymentRequiredError();
      }
      const confirmed = await bookingsClient.confirm(held.id, held.version);
      const booking: Booking = {
        id: confirmed.id,
        providerId: input.providerId,
        provider: input.provider,
        date: input.date,
        time: input.time,
        format: input.format,
        forName: input.forName,
        reason: input.reason,
        status: "upcoming",
        live: { version: confirmed.version, serviceId: "", priceKobo: confirmed.price_minor },
      };
      setBookings((current) => [booking, ...current.filter((item) => item.id !== booking.id)]);
      void reload();
      return booking;
    },
    [live, reload],
  );

  const cancelBooking = useCallback(
    async (id: string) => {
      if (!live) {
        setBookings((current) => current.map((item) => (item.id === id ? { ...item, status: "cancelled" } : item)));
        return;
      }
      const booking = bookings.find((item) => item.id === id);
      if (!booking?.live) throw new Error("Unknown booking");
      try {
        await bookingsClient.cancel(id, booking.live.version);
      } finally {
        await reload();
      }
    },
    [live, bookings, reload],
  );

  const reschedule = useCallback(
    async (id: string, date: string, time: string, slotId?: string) => {
      if (!live) {
        setBookings((current) => current.map((item) => (item.id === id ? { ...item, date, time } : item)));
        return;
      }
      const booking = bookings.find((item) => item.id === id);
      if (!booking?.live || !slotId) throw new Error("Unknown booking or slot");
      try {
        await bookingsClient.reschedule(id, booking.live.version, slotId);
      } finally {
        await reload();
      }
    },
    [live, bookings, reload],
  );

  const markReviewed = useCallback((id: string) => {
    setBookings((current) => current.map((item) => (item.id === id ? { ...item, reviewed: true } : item)));
  }, []);

  const value = useMemo(
    () => ({ bookings, loading, loadFailed, reload, addBooking, cancelBooking, reschedule, markReviewed }),
    [bookings, loading, loadFailed, reload, addBooking, cancelBooking, reschedule, markReviewed],
  );
  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings(): BookingsContextValue {
  const value = useContext(BookingsContext);
  if (!value) throw new Error("useBookings must be used inside <BookingsProvider>");
  return value;
}

/** Plain-language message for a failed booking action. */
export function bookingErrorMessage(error: unknown): string {
  if (error instanceof PaymentRequiredError) return "This visit needs payment, and online payment isn't available yet. You haven't been charged.";
  const code = isApiError(error) ? error.code : undefined;
  if (code === "CONFLICT") return "That time is no longer available, or the booking changed. Please pick another time.";
  if (code === "NETWORK_ERROR") return "We couldn't reach Health Aid. Check your connection and try again.";
  if (code === "UNAUTHENTICATED") return "Your session has ended. Please sign in again.";
  if (code === "FORBIDDEN") return "Please finish setting up your profile before booking.";
  return "Something went wrong. Please try again.";
}
