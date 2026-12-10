import { diagnosticsApi, isApiError, type CareOffering, type DiagnosticOrder } from "@health-aid/types";
import { apiClient } from "@/lib/api";
import { apiErrorMessage } from "@/lib/api-errors";

export const diagnostics = diagnosticsApi(apiClient);
const PAGE = 50;

async function pages<T>(read: (offset: number) => Promise<{ items: T[]; limit: number }>, max = 1000): Promise<T[]> {
  const all: T[] = [];
  for (let offset = 0; offset < max; offset += PAGE) {
    const page = await read(offset);
    all.push(...page.items);
    if (page.items.length < page.limit) break;
  }
  return all;
}

/** Lab tests and scans offered by verified partners. */
export const allTests = (): Promise<CareOffering[]> => pages(diagnostics.catalogue, 2000);
export const allLabOrders = (): Promise<DiagnosticOrder[]> => pages(diagnostics.orders);

export const testKind: Partial<Record<CareOffering["kind"], string>> = { laboratory: "Lab test", imaging: "Scan or X-ray" };
export const attendance = { centre: "At the lab", home: "Sample taken at home" } as const;

export const labState: Record<DiagnosticOrder["state"], { label: string; tone: "brand" | "warning" | "success" | "muted" }> = {
  booked: { label: "Booked", tone: "brand" },
  received: { label: "Sample received", tone: "warning" },
  released: { label: "Results ready", tone: "success" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

/** How long the lab may see the order and add results (the API allows up to a year). */
export const sharingOptions = [
  { value: "30", label: "1 month" },
  { value: "90", label: "3 months" },
  { value: "365", label: "1 year" },
] as const;
export type SharingDays = (typeof sharingOptions)[number]["value"];

/** What the patient chose while booking, kept until the paid booking becomes a lab order. */
export interface PendingLabOrder {
  requestKey: string;
  /** Fixed when the patient chooses, so a retried request matches the first one exactly. */
  consentExpiresAt: string;
  address?: string;
  area?: string;
}

export function newPending(sharingDays: SharingDays, address?: string, area?: string): PendingLabOrder {
  return {
    requestKey: crypto.randomUUID(),
    consentExpiresAt: new Date(Date.now() + Number(sharingDays) * 86_400_000).toISOString(),
    address: address?.trim() || undefined,
    area: area?.trim() || undefined,
  };
}

const key = (bookingId: string) => `health-aid:lab-order:${bookingId}`;

// Session storage only: cleared when the tab closes, never sent anywhere but the API.
export function savePending(bookingId: string, pending: PendingLabOrder) {
  try {
    sessionStorage.setItem(key(bookingId), JSON.stringify(pending));
  } catch {
    /* The patient can still finish the order from the Labs screen. */
  }
}

export function readPending(bookingId: string): PendingLabOrder | null {
  try {
    const raw = sessionStorage.getItem(key(bookingId));
    return raw ? (JSON.parse(raw) as PendingLabOrder) : null;
  } catch {
    return null;
  }
}

export function clearPending(bookingId: string) {
  try {
    sessionStorage.removeItem(key(bookingId));
  } catch {
    /* Nothing to clear. */
  }
}

/** Turns a confirmed (paid) lab booking into a lab order the lab can work on. */
export async function createLabOrder(bookingId: string, pending: PendingLabOrder): Promise<DiagnosticOrder> {
  const order = await diagnostics.createOrder({
    bookingId,
    requestKey: pending.requestKey,
    consentExpiresAt: pending.consentExpiresAt,
    address: pending.address,
    area: pending.area,
  });
  clearPending(bookingId);
  return order;
}

export function labErrorMessage(error: unknown): string {
  if (isApiError(error)) {
    if (error.code === "NOT_FOUND") return "We couldn't find a confirmed booking for this test. If you just paid, wait a minute and try again.";
    if (error.code === "INVALID_REQUEST") return "Please check the address and area, then try again.";
    if (error.code === "CONFLICT") return "This lab order was already started with different details. Refresh the page to see it.";
  }
  return apiErrorMessage(error);
}
