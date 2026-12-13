import type { ApiClient } from "./client";
import type { HistoryPage } from "./users";
export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  /** Where the notice leads in the app; only for non-clinical updates. */
  href?: string;
  created_at: string;
  read_at: string | null;
}
export interface NotificationPreferences {
  email: boolean;
  sms: boolean;
  push: boolean;
  version: number;
}
export interface SupportTicket {
  id: string;
  category: "account" | "booking" | "payment" | "technical" | "complaint";
  subject: string;
  state: "open" | "in_progress" | "escalated" | "resolved" | "closed";
  assigned_to: string | null;
  version: number;
  created_at: string;
}
export interface SupportMessage {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}
export interface PharmacyProduct {
  id: string;
  organization_id: string;
  sku: string;
  name: string;
  strength: string;
  prescription_required: boolean;
  price_minor: number;
  currency: "NGN";
  stock: number;
  version: number;
  /** The pharmacy's public listing details (catalogue only). */
  pharmacy_name?: string;
  pharmacy_city?: string;
  pharmacy_state?: string;
}
export interface PharmacyOrderInput {
  organizationId: string;
  requestKey: string;
  mode: "pickup" | "delivery";
  address?: string;
  items: Array<{ productId: string; quantity: number }>;
  prescriptionConsultationId?: string;
  prescriptionArtifactId?: string;
}
export interface PharmacyOrder {
  id: string;
  organization_id: string;
  patient_user_id: string;
  state:
    | "submitted"
    | "verified"
    | "rejected"
    | "cancelled"
    | "ready"
    | "dispatched"
    | "completed";
  mode: "pickup" | "delivery";
  total_minor: number;
  currency: "NGN";
  version: number;
  paid_at: string | null;
  tracking_reference: string | null;
  created_at: string;
}
const enc = encodeURIComponent;
export function notificationsApi(c: ApiClient) {
  return {
    inbox: (offset = 0) =>
      c.request<HistoryPage<NotificationItem>>(
        `/notifications?offset=${offset}`,
      ),
    markRead: (id: string) =>
      c.request<{ id: string; read_at: string }>(
        `/notifications/${enc(id)}/read`,
        { method: "POST" },
      ),
    preferences: () =>
      c.request<NotificationPreferences>("/notifications/preferences"),
    savePreferences: (body: NotificationPreferences) =>
      c.request<NotificationPreferences>("/notifications/preferences", {
        method: "PUT",
        body,
      }),
    subscribe: (body: { endpoint: string; p256dh: string; auth: string }) =>
      c.request<{ id: string }>("/notifications/push-subscriptions", {
        method: "POST",
        body,
      }),
    unsubscribe: (id: string) =>
      c.request<{ deleted: true }>(
        `/notifications/push-subscriptions/${enc(id)}`,
        { method: "DELETE" },
      ),
  };
}
export function supportApi(c: ApiClient) {
  return {
    create: (body: {
      requestKey: string;
      category: SupportTicket["category"];
      subject: string;
      message: string;
    }) =>
      c.request<SupportTicket>("/support/tickets", { method: "POST", body }),
    list: (offset = 0) =>
      c.request<HistoryPage<SupportTicket>>(
        `/support/tickets?offset=${offset}`,
      ),
    messages: (id: string, offset = 0) =>
      c.request<HistoryPage<SupportMessage>>(
        `/support/tickets/${enc(id)}/messages?offset=${offset}`,
      ),
    message: (id: string, body: { requestKey: string; body: string }) =>
      c.request<SupportMessage>(`/support/tickets/${enc(id)}/messages`, {
        method: "POST",
        body,
      }),
    action: (
      id: string,
      body: {
        version: number;
        action: "escalate" | "close" | "reopen";
        evidenceReference: string;
      },
    ) =>
      c.request<SupportTicket>(`/support/tickets/${enc(id)}/actions`, {
        method: "POST",
        body,
      }),
    help: (offset = 0) =>
      c.request<
        HistoryPage<{
          id: string;
          title: string;
          body: string;
          version: number;
        }>
      >(`/help?offset=${offset}`, { auth: false }),
  };
}
export function pharmacyApi(c: ApiClient) {
  return {
    catalogue: (offset = 0) =>
      c.request<HistoryPage<PharmacyProduct>>(
        `/pharmacy/catalogue?offset=${offset}`,
        { auth: false },
      ),
    create: (body: PharmacyOrderInput) =>
      c.request<PharmacyOrder>("/pharmacy/orders", { method: "POST", body }),
    list: (offset = 0) =>
      c.request<HistoryPage<PharmacyOrder>>(
        `/pharmacy/orders?offset=${offset}`,
      ),
    read: (id: string) =>
      c.request<
        PharmacyOrder & {
          items: Array<{
            product_id: string;
            quantity: number;
            name: string;
            strength: string;
            price_minor: number;
          }>;
          events: Array<{ state: string; created_at: string }>;
        }
      >(`/pharmacy/orders/${enc(id)}`),
    cancel: (
      id: string,
      body: { version: number; evidenceReference: string },
    ) =>
      c.request<PharmacyOrder>(`/pharmacy/orders/${enc(id)}/transition`, {
        method: "POST",
        body: { ...body, action: "cancel" },
      }),
  };
}
export function adminOperationsApi(c: ApiClient) {
  return {
    users: (offset = 0) =>
      c.request<
        HistoryPage<{ id: string; status: string; created_at: string }>
      >(`/admin/operations/users?offset=${offset}`),
    setStatus: (
      id: string,
      body: { status: "active" | "suspended"; evidenceReference: string },
    ) =>
      c.request<{ id: string; status: string }>(
        `/admin/operations/users/${enc(id)}/status`,
        { method: "POST", body },
      ),
    audit: (offset = 0) =>
      c.request<
        HistoryPage<{
          id: string;
          actor_user_id: string | null;
          action: string;
          resource_type: string;
          resource_id: string;
          occurred_at: string;
        }>
      >(`/admin/operations/audit?offset=${offset}`),
    /** One account by exact email (patients are never listed in bulk). */
    findUser: (email: string) =>
      c.request<AdminUser>(
        `/admin/operations/users/find?email=${enc(email)}`,
      ),
    staff: (offset = 0) =>
      c.request<HistoryPage<StaffAccount>>(
        `/admin/operations/staff?offset=${offset}`,
      ),
    /** The code is returned once and never stored in readable form. */
    issueSetupCode: (
      id: string,
      body: { replace: boolean; evidenceReference: string },
    ) =>
      c.request<{ code: string; expiresAt: string; passkeysRemoved: boolean }>(
        `/admin/operations/staff/${enc(id)}/setup-code`,
        { method: "POST", body },
      ),
  };
}
export interface AdminUser {
  id: string;
  email: string;
  status: string;
  created_at: string;
  roles: string[];
}
export interface StaffAccount {
  id: string;
  email: string;
  status: string;
  roles: string[];
  passkeys: number;
  setup_code_expires_at: string | null;
}
