import type { ApiClient } from "./client";
import type { HistoryPage } from "./users";
export type CareKind =
  | "laboratory"
  | "imaging"
  | "vaccination"
  | "screening"
  | "dental"
  | "eye"
  | "wellness";
export interface CareOfferingInput {
  serviceId: string;
  kind: CareKind;
  mode: "centre" | "home";
  instructions: string;
  active: boolean;
  version?: number;
}
export interface CareOffering {
  id: string;
  name: string;
  preparation: string;
  instructions: string;
  kind: CareKind;
  attendance_mode: "centre" | "home";
  price_minor: number;
  currency: "NGN";
  organization_id: string;
  /** From the bookable service listing the offering is attached to. */
  partner_name?: string;
  provider_name?: string;
  /** The clinician's profile, for booking on their page. */
  provider_id?: string;
  city?: string;
  state?: string;
  duration_minutes?: number;
  description?: string;
}
export interface DiagnosticOrderInput {
  bookingId: string;
  requestKey: string;
  consentExpiresAt: string;
  address?: string;
  area?: string;
}
export interface DiagnosticOrder {
  id: string;
  booking_id: string;
  state: "booked" | "received" | "released" | "cancelled";
  version: number;
  created_at: string;
}
export interface DiagnosticValue {
  code: string;
  value: number;
  unit: string;
  referenceRange?: string;
}
export interface DiagnosticResultInput {
  version: number;
  report: string;
  values: DiagnosticValue[];
  critical: boolean;
  escalationReference?: string;
  correctionReason?: string;
  fileIds?: string[];
}
export interface DiagnosticResult {
  id: string;
  revision: number;
  status: "draft" | "released" | "superseded";
  content: { report: string; values: DiagnosticValue[] };
  critical: boolean;
  released_at: string | null;
  correction_reason: string | null;
}
export interface DiagnosticFile {
  id: string;
  purpose: "request" | "result";
  bytes: number;
  content_type: string;
  status: string;
}
export interface DiagnosticDetail extends DiagnosticOrder {
  mode: "centre" | "home";
  consent_active: boolean;
  consent_expires_at: string;
  results: DiagnosticResult[];
  files: DiagnosticFile[];
}
export interface PreventiveRecordInput {
  bookingId: string;
  notes: string;
  vaccine?: string;
  batch?: string;
  dose?: number;
  dueAt?: string;
}
export interface PreventiveRecord {
  id: string;
  booking_id: string;
  kind: CareKind;
  details: Omit<PreventiveRecordInput, "bookingId" | "dueAt">;
  due_at: string | null;
  created_at: string;
}
export interface WalletEntry {
  id: string;
  amount_minor: number;
  kind: "topup" | "purchase" | "refund" | "promotion";
  reference: string;
  created_at: string;
}
export interface WalletHistory extends HistoryPage<WalletEntry> {
  currency: "NGN";
  balanceMinor: number;
  frozen: boolean;
}
export interface WalletTopup {
  id: string;
  amount_minor: number;
  status: "pending" | "credited" | "review_required";
  checkout_url: string | null;
  created_at: string;
}
export interface WalletPolicyInput {
  enabled: boolean;
  maxBalanceMinor: number;
  maxTransactionMinor: number;
  evidenceReference: string;
}
export interface WalletPolicy {
  id: string;
  enabled: boolean;
  max_balance_minor: number;
  max_transaction_minor: number;
  evidence_reference: string;
  created_at: string;
}
/** The wallet limits in force (none until an administrator sets them) and the top-up payment provider. */
export interface WalletPolicyState {
  policy: WalletPolicy | null;
  provider: "paystack" | "whop";
  /** False when the provider's keys aren't set on the API, so top-ups can't reach a payment page. */
  providerReady: boolean;
}
export interface WalletPurchaseInput {
  requestKey: string;
  bookingId?: string;
  pharmacyOrderId?: string;
  equipmentOrderId?: string;
}
export interface LogisticsTask {
  id: string;
  kind: "delivery" | "collection";
  state:
    | "requested"
    | "assigned"
    | "accepted"
    | "in_transit"
    | "completed"
    | "failed"
    | "cancelled";
  version: number;
  created_at: string;
}
export interface LogisticsDetail extends LogisticsTask {
  address: string;
  facilityAddress: string;
  scheduledAt: string | null;
  area: string;
  events: Array<{ state: string; created_at: string }>;
}
export interface LogisticsOperatorInput {
  id?: string;
  version?: number;
  name: string;
  kind: "internal" | "partner";
  organizationId?: string;
  ownerUserId: string;
  areas: string[];
  services: Array<"delivery" | "collection">;
  enabled: boolean;
  evidenceReference: string;
}
export interface LogisticsOperator {
  id: string;
  version: number;
  name: string;
  kind: "internal" | "partner";
  organization_id: string | null;
  owner_user_id: string;
  areas: string[];
  services: Array<"delivery" | "collection">;
  enabled: boolean;
  evidence_reference: string;
}
const enc = encodeURIComponent;
export function diagnosticsApi(c: ApiClient) {
  return {
    catalogue: (offset = 0) =>
      c.request<HistoryPage<CareOffering>>(
        `/diagnostics/catalogue?offset=${offset}`,
        { auth: false },
      ),
    saveOffering: (body: CareOfferingInput) =>
      c.request("/diagnostics/admin/offerings", { method: "PUT", body }),
    createOrder: (body: DiagnosticOrderInput) =>
      c.request<DiagnosticOrder>("/diagnostics/orders", {
        method: "POST",
        body,
      }),
    orders: (offset = 0) =>
      c.request<HistoryPage<DiagnosticOrder>>(
        `/diagnostics/orders?offset=${offset}`,
      ),
    assigned: (offset = 0) =>
      c.request<HistoryPage<DiagnosticOrder>>(
        `/diagnostics/assigned?offset=${offset}`,
      ),
    order: (id: string) =>
      c.request<DiagnosticDetail>(`/diagnostics/orders/${enc(id)}`),
    consent: (id: string, body: { version: number; active: boolean }) =>
      c.request<DiagnosticOrder>(`/diagnostics/orders/${enc(id)}/consent`, {
        method: "PUT",
        body,
      }),
    receive: (id: string, version: number) =>
      c.request<DiagnosticOrder>(`/diagnostics/orders/${enc(id)}/receive`, {
        method: "POST",
        body: { version },
      }),
    draft: (id: string, body: DiagnosticResultInput) =>
      c.request<DiagnosticResult>(`/diagnostics/orders/${enc(id)}/results`, {
        method: "POST",
        body,
      }),
    release: (id: string, resultId: string, version: number) =>
      c.request<{ released: boolean }>(
        `/diagnostics/orders/${enc(id)}/results/${enc(resultId)}/release`,
        { method: "POST", body: { version } },
      ),
    upload: (
      id: string,
      body: {
        requestKey: string;
        purpose: "request" | "result";
        contentBase64: string;
      },
    ) =>
      c.request<{
        id: string;
        status: string;
        purpose: string;
        bytes: number;
        contentType: string;
      }>(`/diagnostics/orders/${enc(id)}/files`, { method: "POST", body }),
    // Downloads require an authenticated fetch returning a Blob, not the JSON client.
    filePath: (id: string, fileId: string) =>
      `/diagnostics/orders/${enc(id)}/files/${enc(fileId)}`,
    trends: (offset = 0) =>
      c.request<
        HistoryPage<{
          order_id: string;
          result_id: string;
          released_at: string;
          values: DiagnosticValue[];
        }>
      >(`/diagnostics/trends?offset=${offset}`),
  };
}
export function preventiveApi(c: ApiClient) {
  return {
    catalogue: (offset = 0) =>
      c.request<HistoryPage<CareOffering>>(
        `/preventive/catalogue?offset=${offset}`,
        { auth: false },
      ),
    wellness: (offset = 0) =>
      c.request<HistoryPage<CareOffering>>(
        `/preventive/wellness?offset=${offset}`,
        { auth: false },
      ),
    record: (body: PreventiveRecordInput) =>
      c.request<PreventiveRecord>("/preventive/records", {
        method: "POST",
        body,
      }),
    records: (offset = 0) =>
      c.request<HistoryPage<PreventiveRecord>>(
        `/preventive/records?offset=${offset}`,
      ),
  };
}
export function walletApi(c: ApiClient) {
  return {
    history: (offset = 0) =>
      c.request<WalletHistory>(`/wallet?offset=${offset}`),
    topup: (body: { requestKey: string; amountMinor: number }) =>
      c.request<WalletTopup>("/wallet/topups", { method: "POST", body }),
    readTopup: (id: string) =>
      c.request<WalletTopup>(`/wallet/topups/${enc(id)}`),
    reconcile: (id: string) =>
      c.request<WalletTopup>(`/wallet/topups/${enc(id)}/reconcile`, {
        method: "POST",
      }),
    purchase: (body: WalletPurchaseInput) =>
      c.request<{ paymentId: string; balanceMinor: number; currency: "NGN" }>(
        "/wallet/purchases",
        { method: "POST", body },
      ),
    refund: (id: string) =>
      c.request(`/wallet/refunds/${enc(id)}`, { method: "POST" }),
    currentPolicy: () =>
      c.request<WalletPolicyState>("/admin/wallet/policies/current"),
    policy: (body: WalletPolicyInput) =>
      c.request<WalletPolicy>("/admin/wallet/policies", { method: "POST", body }),
    promotion: (body: {
      requestKey: string;
      userId: string;
      amountMinor: number;
      evidenceReference: string;
    }) =>
      c.request<{ id: string }>("/admin/wallet/promotions", {
        method: "POST",
        body,
      }),
    approvePromotion: (id: string) =>
      c.request<{ approved: boolean }>(
        `/admin/wallet/promotions/${enc(id)}/approve`,
        { method: "POST" },
      ),
    freeze: (
      id: string,
      body: { frozen: boolean; evidenceReference: string },
    ) =>
      c.request<{ frozen: boolean }>(
        `/admin/wallet/accounts/${enc(id)}/freeze`,
        { method: "PUT", body },
      ),
    reviewQueue: (offset = 0) =>
      c.request<HistoryPage<WalletTopup>>(
        `/admin/wallet/review?offset=${offset}`,
      ),
  };
}
export function logisticsApi(c: ApiClient) {
  return {
    request: (body: {
      pharmacyOrderId?: string;
      equipmentOrderId?: string;
      diagnosticOrderId?: string;
      area: string;
    }) =>
      c.request<LogisticsTask>("/logistics/requests", { method: "POST", body }),
    tasks: (offset = 0) =>
      c.request<HistoryPage<LogisticsTask>>(
        `/logistics/tasks?offset=${offset}`,
      ),
    task: (id: string) =>
      c.request<LogisticsDetail>(`/logistics/tasks/${enc(id)}`),
    transition: (
      id: string,
      body: {
        version: number;
        action: "accept" | "collect" | "complete" | "fail" | "cancel";
        evidenceReference: string;
      },
    ) =>
      c.request<LogisticsTask>(`/logistics/tasks/${enc(id)}/transition`, {
        method: "POST",
        body,
      }),
    operators: (offset = 0) =>
      c.request<HistoryPage<LogisticsOperator>>(
        `/admin/logistics/operators?offset=${offset}`,
      ),
    saveOperator: (body: LogisticsOperatorInput) =>
      c.request<LogisticsOperator>("/admin/logistics/operators", {
        method: "PUT",
        body,
      }),
    staff: (
      id: string,
      body: {
        userId: string;
        clinical: boolean;
        enabled: boolean;
        expiresAt: string;
        evidenceReference: string;
      },
    ) =>
      c.request(`/admin/logistics/operators/${enc(id)}/staff`, {
        method: "PUT",
        body,
      }),
    queue: (offset = 0) =>
      c.request<HistoryPage<LogisticsTask>>(
        `/admin/logistics/tasks?offset=${offset}`,
      ),
    assign: (
      id: string,
      body: {
        version: number;
        operatorId: string;
        userId: string;
        evidenceReference: string;
      },
    ) =>
      c.request<LogisticsTask>(`/admin/logistics/tasks/${enc(id)}/assign`, {
        method: "POST",
        body,
      }),
  };
}
