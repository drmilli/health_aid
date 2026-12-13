import type { ApiClient } from "./client";
import type { HistoryPage } from "./users";

const enc = encodeURIComponent;

/** Mirrors equipment_products.category (migration 0017). */
export type EquipmentCategory =
  | "mobility"
  | "monitoring"
  | "respiratory"
  | "beds_furniture"
  | "consumables"
  | "hygiene_supplies"
  | "mother_baby"
  | "other";

export interface EquipmentProduct {
  id: string;
  organization_id: string;
  vendor_name: string;
  vendor_city: string | null;
  category: EquipmentCategory;
  sku: string;
  name: string;
  specifications: Record<string, string>;
  certification_reference: string;
  warranty_months: number;
  usage_guide: string;
  returns_policy: string;
  price_minor: number;
  /** 0 when the product can't be rented. */
  rental_daily_minor: number;
  deposit_minor: number;
  stock: number;
  installation_available: boolean;
  version: number;
}

export type EquipmentOrderState = "submitted" | "cancelled" | "paid" | "dispatched" | "delivered" | "installed" | "return_requested" | "returned";

export interface EquipmentOrderSummary {
  id: string;
  state: EquipmentOrderState;
  mode: "purchase" | "rental";
  quantity: number;
  rental_days: number | null;
  total_minor: number;
  deposit_minor: number;
  version: number;
  created_at: string;
  product_name: string | null;
}

export interface EquipmentOrderInput {
  productId: string;
  requestKey: string;
  quantity: number;
  mode: "purchase" | "rental";
  rentalDays?: number;
  address: string;
  installationRequested: boolean;
}

export function equipmentApi(c: ApiClient) {
  return {
    catalogue: (offset = 0) => c.request<HistoryPage<EquipmentProduct>>(`/equipment/catalogue?offset=${offset}`, { auth: false }),
    order: (body: EquipmentOrderInput) => c.request<EquipmentOrderSummary>("/equipment/orders", { method: "POST", body }),
    orders: (offset = 0) => c.request<HistoryPage<EquipmentOrderSummary>>(`/equipment/orders?offset=${offset}`),
    transition: (id: string, body: { version: number; action: "cancel" | "request_return"; evidenceReference: string }) =>
      c.request<EquipmentOrderSummary>(`/equipment/orders/${enc(id)}/transition`, { method: "POST", body }),
  };
}

export type HygieneService = "fumigation" | "pest_control" | "disinfection" | "deep_cleaning" | "medical_waste" | "water_tank";
export type HygieneProperty = "home" | "office" | "clinic" | "school" | "warehouse" | "other";
export type HygieneTimeWindow = "morning" | "afternoon" | "evening" | "any";
export type HygieneState = "submitted" | "quoted" | "scheduled" | "completed" | "cancelled";

export interface HygieneRequest {
  id: string;
  service: HygieneService;
  property: HygieneProperty;
  rooms: number;
  address: string;
  city: string;
  preferred_date: string;
  time_window: HygieneTimeWindow;
  notes: string | null;
  state: HygieneState;
  quote_minor: number | null;
  scheduled_for: string | null;
  staff_note: string | null;
  /** Set once the patient has paid the quoted price from their wallet. */
  paid_minor: number | null;
  paid_at: string | null;
  /** Set if a paid request was cancelled and the money went back to the wallet. */
  refunded_at: string | null;
  version: number;
  created_at: string;
  updated_at: string;
}

/** Staff view adds the patient's first name and phone so the team can call them. */
export interface HygieneAdminRequest extends HygieneRequest {
  first_name: string | null;
  contact_phone: string | null;
}

export interface HygieneRequestInput {
  requestKey: string;
  service: HygieneService;
  property: HygieneProperty;
  rooms: number;
  address: string;
  city: string;
  preferredDate: string;
  timeWindow: HygieneTimeWindow;
  notes?: string;
}

export function hygieneApi(c: ApiClient) {
  return {
    create: (body: HygieneRequestInput) => c.request<HygieneRequest>("/hygiene/requests", { method: "POST", body }),
    list: (offset = 0) => c.request<HistoryPage<HygieneRequest>>(`/hygiene/requests?offset=${offset}`),
    pay: (id: string, version: number) => c.request<HygieneRequest>(`/hygiene/requests/${enc(id)}/pay`, { method: "POST", body: { version } }),
    cancel: (id: string, version: number) => c.request<HygieneRequest>(`/hygiene/requests/${enc(id)}/cancel`, { method: "POST", body: { version } }),
    adminList: (state?: HygieneState, offset = 0) =>
      c.request<HistoryPage<HygieneAdminRequest>>(`/hygiene/admin/requests?offset=${offset}${state ? `&state=${state}` : ""}`),
    adminUpdate: (
      id: string,
      body: { version: number; action: "quote" | "schedule" | "complete" | "cancel"; quoteMinor?: number; scheduledFor?: string; note?: string },
    ) => c.request<HygieneRequest>(`/hygiene/admin/requests/${enc(id)}`, { method: "POST", body }),
  };
}
