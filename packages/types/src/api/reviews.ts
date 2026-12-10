import type { ApiClient } from "./client";

export type ReviewState = "pending" | "published" | "rejected" | "withdrawn";

/** A review the signed-in patient wrote. */
export interface MyReview {
  id: string;
  booking_id: string | null;
  equipment_order_id: string | null;
  service_id: string | null;
  product_id: string | null;
  rating: number;
  body: string;
  state: ReviewState;
  version: number;
  created_at: string;
}

/** A published review as anyone sees it: no name, only the month it was written. */
export interface PublicReview {
  id: string;
  rating: number;
  body: string;
  /** YYYY-MM */
  month: string;
}

export interface PublicReviews {
  items: PublicReview[];
  summary: { count: number; average: number | null };
  offset: number;
  limit: number;
}

/** A review waiting for moderation. The patient's identity is never included. */
export interface PendingReview {
  id: string;
  rating: number;
  body: string;
  state: "pending";
  version: number;
  created_at: string;
  service_name: string | null;
  provider_name: string | null;
  product_name: string | null;
}

export interface NewReview {
  bookingId?: string;
  equipmentOrderId?: string;
  rating: number;
  body: string;
}

interface Page<T> {
  items: T[];
  offset: number;
  limit: number;
}

/** Verified reviews: only patients with a completed visit or a delivered order can write one. */
export function reviewsApi(client: ApiClient) {
  const q = encodeURIComponent;
  return {
    /** New reviews wait for a moderator before they are shown. */
    create: (review: NewReview) =>
      client.request<MyReview>("/reviews", {
        method: "POST",
        body: { ...review, publicConsent: true },
      }),
    mine: (offset = 0) =>
      client.request<Page<MyReview>>(`/reviews/mine?offset=${offset}`),
    withdraw: (id: string, version: number) =>
      client.request<Pick<MyReview, "id" | "state" | "version">>(
        `/reviews/${q(id)}/withdraw`,
        { method: "POST", body: { version } },
      ),
    forService: (serviceId: string, offset = 0) =>
      client.request<PublicReviews>(
        `/reviews/services/${q(serviceId)}?offset=${offset}`,
      ),
    forProduct: (productId: string, offset = 0) =>
      client.request<PublicReviews>(
        `/reviews/products/${q(productId)}?offset=${offset}`,
      ),
    /** Clinician: an in-person visit has happened (after its end time). */
    completeVisit: (bookingId: string, evidenceReference: string) =>
      client.request<unknown>(`/reviews/bookings/${q(bookingId)}/complete`, {
        method: "POST",
        body: { evidenceReference },
      }),
    /** Admin: reviews waiting for moderation, oldest first. */
    queue: (offset = 0) =>
      client.request<Page<PendingReview>>(
        `/reviews/admin/queue?offset=${offset}`,
      ),
    moderate: (
      id: string,
      version: number,
      state: "published" | "rejected",
      evidenceReference: string,
    ) =>
      client.request<{ id: string; state: ReviewState; version: number }>(
        `/reviews/admin/${q(id)}/moderate`,
        { method: "POST", body: { version, state, evidenceReference } },
      ),
  };
}
