"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { addDays, lagosToday } from "@/features/providers/api";
import { env } from "@/lib/env";
import type { ConsultFormat } from "@/features/providers/types";

export interface Booking {
  id: string;
  providerId: string;
  date: string;
  time: string;
  format: ConsultFormat;
  status: "upcoming" | "completed" | "cancelled";
  /** Who the consultation is for (self or a dependant). */
  forName?: string;
  reason?: string;
  reviewed?: boolean;
}

interface BookingsContextValue {
  bookings: Booking[];
  addBooking: (booking: Omit<Booking, "id" | "status">) => Booking;
  cancelBooking: (id: string) => void;
  reschedule: (id: string, date: string, time: string) => void;
  markReviewed: (id: string) => void;
}

const BookingsContext = createContext<BookingsContextValue | null>(null);

/**
 * In-memory bookings for the preview. Nothing is persisted or sent anywhere, and it resets on reload.
 * Replace with the bookings API (atomic slot reservation, payment, reconciliation) when it exists.
 */
/** Synthetic starter bookings so the demo has something to show. */
function sampleBookings(): Booking[] {
  if (!env.demoMode) return [];
  const today = lagosToday();
  return [
    { id: "sample-1", providerId: "p1", date: addDays(today, 2), time: "10:00", format: "video", status: "upcoming" },
    { id: "sample-2", providerId: "p4", date: addDays(today, -12), time: "15:00", format: "chat", status: "completed" },
  ];
}

export function BookingsProvider({ children }: { children: ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>(sampleBookings);

  const addBooking = useCallback((input: Omit<Booking, "id" | "status">) => {
    const booking: Booking = { ...input, id: crypto.randomUUID(), status: "upcoming" };
    setBookings((current) => [booking, ...current]);
    return booking;
  }, []);

  const cancelBooking = useCallback((id: string) => {
    setBookings((current) => current.map((item) => (item.id === id ? { ...item, status: "cancelled" } : item)));
  }, []);

  const reschedule = useCallback((id: string, date: string, time: string) => {
    setBookings((current) => current.map((item) => (item.id === id ? { ...item, date, time } : item)));
  }, []);
  const markReviewed = useCallback((id: string) => {
    setBookings((current) => current.map((item) => (item.id === id ? { ...item, reviewed: true } : item)));
  }, []);

  const value = useMemo(
    () => ({ bookings, addBooking, cancelBooking, reschedule, markReviewed }),
    [bookings, addBooking, cancelBooking, reschedule, markReviewed],
  );
  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}

export function useBookings(): BookingsContextValue {
  const value = useContext(BookingsContext);
  if (!value) throw new Error("useBookings must be used inside <BookingsProvider>");
  return value;
}
