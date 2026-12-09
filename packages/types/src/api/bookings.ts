import type { ApiClient } from "./client";
import type { HistoryPage } from "./users";
export interface ServiceInput {
  providerId: string;
  organizationId: string;
  name: string;
  description: string;
  preparation: string;
  mode: "in_person" | "telehealth";
  category: "clinical" | "wellness";
  priceMinor: number;
  currency: "NGN";
  durationMinutes: number;
  holdMinutes: number;
  cancellationNoticeMinutes: number;
  rescheduleNoticeMinutes: number;
  active: boolean;
}
export interface ServiceProfile {
  id: string;
  provider_id: string;
  organization_id: string;
  name: string;
  description: string;
  preparation: string;
  mode: ServiceInput["mode"];
  category: ServiceInput["category"];
  price_minor: number;
  currency: "NGN";
  duration_minutes: number;
  hold_minutes: number;
  cancellation_notice_minutes: number;
  reschedule_notice_minutes: number;
  active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}
export interface ServiceListing extends ServiceProfile {
  provider_name: string;
  partner_name: string;
  specialty: string;
  languages: string[];
  city: string;
  state: string;
  /** The health form this service's specialty requires before an online visit, when one is pinned. */
  specialty_intake_form_id?: string | null;
  /** Formats allowed by the service's specialty, when it is tied to one. */
  allowed_modes?: ("video" | "audio" | "chat" | "in_person")[] | null;
  /** Published verified reviews only (migration 0012). */
  rating_count?: number;
  rating_average?: number | null;
}
export interface SearchInput {
  q?: string;
  city?: string;
  specialty?: string;
  language?: string;
  mode?: ServiceInput["mode"];
  category?: ServiceInput["category"];
  minPriceMinor?: number;
  maxPriceMinor?: number;
  available?: "true" | "false";
  sort?: "name" | "rating";
  minRating?: number;
  offset?: number;
}
export interface AppointmentSlot {
  id: string;
  service_id: string;
  provider_id: string;
  starts_at: string;
  ends_at: string;
  enabled: boolean;
  created_at: string;
}
export interface Booking {
  id: string;
  patient_user_id: string;
  slot_id: string;
  idempotency_key: string;
  status: "held" | "confirmed" | "cancelled" | "expired";
  hold_expires_at: string;
  price_minor: number;
  currency: "NGN";
  cancellation_notice_minutes: number;
  reschedule_notice_minutes: number;
  version: number;
  created_at: string;
  updated_at: string;
}
export interface BookingDetail extends Booking {
  starts_at: string;
  ends_at: string;
  service_id: string;
}
const escapeId = encodeURIComponent;
export function catalogueApi(client: ApiClient) {
  return {
    search: (query: SearchInput = {}) => {
      const params = Object.entries(query)
        .filter(([, value]) => value !== undefined)
        .map(
          ([key, value]) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
        )
        .join("&");
      return client.request<HistoryPage<ServiceListing>>(
        `/directory/search?${params}`,
        { auth: false },
      );
    },
    service: (id: string) =>
      client.request<ServiceListing>(`/directory/services/${escapeId(id)}`, {
        auth: false,
      }),
    adminServices: (offset = 0) =>
      client.request<HistoryPage<ServiceProfile>>(
        `/directory/admin/services?offset=${offset}`,
      ),
    adminService: (id: string) =>
      client.request<ServiceProfile>(
        `/directory/admin/services/${escapeId(id)}`,
      ),
    createService: (body: ServiceInput) =>
      client.request<{ id: string; version: number }>(
        "/directory/admin/services",
        { method: "POST", body },
      ),
    updateService: (id: string, body: ServiceInput & { version: number }) =>
      client.request<{ id: string; version: number }>(
        `/directory/admin/services/${escapeId(id)}`,
        { method: "PUT", body },
      ),
  };
}
export function bookingsApi(client: ApiClient) {
  return {
    availability: (serviceId: string, offset = 0) =>
      client.request<
        HistoryPage<Pick<AppointmentSlot, "id" | "starts_at" | "ends_at">> & {
          timeZone: "Africa/Lagos";
        }
      >(`/bookings/availability/${escapeId(serviceId)}?offset=${offset}`, {
        auth: false,
      }),
    createSlot: (serviceId: string, startsAt: string) =>
      client.request<AppointmentSlot>("/bookings/admin/slots", {
        method: "POST",
        body: { serviceId, startsAt },
      }),
    disableSlot: (id: string) =>
      client.request<void>(`/bookings/admin/slots/${escapeId(id)}`, {
        method: "DELETE",
      }),
    hold: (slotId: string, idempotencyKey: string) =>
      client.request<Booking>("/bookings/holds", {
        method: "POST",
        body: { slotId, idempotencyKey },
      }),
    mine: (offset = 0) =>
      client.request<HistoryPage<BookingDetail>>(
        `/bookings/me?offset=${offset}`,
      ),
    detail: (id: string) =>
      client.request<BookingDetail>(`/bookings/me/${escapeId(id)}`),
    confirm: (id: string, version: number) =>
      client.request<Booking>(`/bookings/me/${escapeId(id)}/confirm`, {
        method: "POST",
        body: { version },
      }),
    cancel: (id: string, version: number) =>
      client.request<Booking>(`/bookings/me/${escapeId(id)}/cancel`, {
        method: "POST",
        body: { version },
      }),
    reschedule: (id: string, version: number, slotId: string) =>
      client.request<Booking>(`/bookings/me/${escapeId(id)}/reschedule`, {
        method: "POST",
        body: { version, slotId },
      }),
  };
}
export interface ProviderService {
  id: string;
  name: string;
  mode: "in_person" | "telehealth";
  durationMinutes: number;
  /** False until the clinician and partner are verified and the service is switched on. */
  bookable: boolean;
}
export interface ProviderSlot {
  id: string;
  serviceId: string;
  startsAt: string;
  endsAt: string;
  bookingId: string | null;
  bookingStatus: "held" | "confirmed" | null;
  /** Only for confirmed bookings. */
  patientFirstName: string | null;
  patientLastName: string | null;
  consultationId: string | null;
  consultationState: string | null;
  /** In-person visits the clinician has marked complete (the patient can then review it). */
  serviceCompleted: boolean;
}
/** The signed-in clinician's own services, opening hours and bookings. */
export function providerScheduleApi(client: ApiClient) {
  const q = encodeURIComponent;
  return {
    /** At most 42 days. */
    schedule: (from: string, to: string) =>
      client.request<{ services: ProviderService[]; slots: ProviderSlot[] }>(
        `/bookings/provider/schedule?from=${q(from)}&to=${q(to)}`,
      ),
    /** Up to 200 start times; past, overlapping or beyond-licence times are skipped. */
    open: (serviceId: string, startsAt: string[]) =>
      client.request<{ created: number; skipped: number }>(
        "/bookings/provider/slots",
        { method: "POST", body: { serviceId, startsAt } },
      ),
    /** Time off: switches off free slots in the range (up to a year). */
    close: (from: string, to: string) =>
      client.request<{ closed: number; booked: number }>(
        "/bookings/provider/slots/close",
        { method: "POST", body: { from, to } },
      ),
    remove: (slotId: string) =>
      client.request<void>(`/bookings/provider/slots/${q(slotId)}`, {
        method: "DELETE",
      }),
  };
}
