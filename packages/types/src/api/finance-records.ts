import type { ApiClient } from "./client";
import type { ClinicalArtifact, ConsultationRecord } from "./telehealth";
import type { HistoryPage } from "./users";
export interface Payment {
  id: string;
  booking_id: string | null;
  pharmacy_order_id: string | null;
  equipment_order_id: string | null;
  provider: "paystack" | "whop" | "wallet";
  amount_minor: number;
  currency: "NGN";
  status: "pending" | "paid" | "paid_unallocated" | "review_required";
  checkout_url: string | null;
  paid_at: string | null;
  created_at: string;
}
export interface RecordFile {
  id: string;
  consultation_id: string;
  uploaded_by: string;
  bytes: number;
  content_type: "application/pdf" | "image/jpeg" | "image/png";
  status: "uploading" | "quarantined" | "clean" | "rejected" | "deleted";
  created_at: string;
  deleted_at: string | null;
}
export interface Settlement {
  id: string;
  payment_id: string;
  organization_id: string;
  gross_minor: number;
  commission_minor: number;
  net_minor: number;
  currency: "NGN";
  status: "held" | "approved" | "paid" | "blocked";
  version: number;
  available_at: string;
  paid_at: string | null;
}
export interface SafetyAssessment {
  id: string;
  consultation_id: string;
  protocol_id: string;
  answers: Record<string, unknown>;
  risk: "routine" | "urgent" | "crisis";
  state: "reviewed" | "escalated" | "resolved";
  version: number;
  resolution: string | null;
}
export function paymentsApi(client: ApiClient) {
  return {
    /** Which provider checkout should use right now (Whop or Paystack). */
    provider: () =>
      client.request<{ provider: "paystack" | "whop"; ready: boolean }>("/payments/provider", { auth: false }),
    checkout: (body: {
      bookingId?: string;
      pharmacyOrderId?: string;
      equipmentOrderId?: string;
      idempotencyKey: string;
      provider: "paystack" | "whop";
    }) =>
      client.request<Payment>("/payments/checkout", { method: "POST", body }),
    read: (id: string) =>
      client.request<Payment>(`/payments/${encodeURIComponent(id)}`),
    requestRefund: (id: string) =>
      client.request<{ id: string; status: string }>(
        `/payments/${encodeURIComponent(id)}/refunds`,
        { method: "POST" },
      ),
    settlements: (offset = 0) =>
      client.request<HistoryPage<Settlement>>(
        `/admin/finance/settlements?offset=${offset}`,
      ),
    policy: (body: {
      commissionBps: number;
      settlementDelayDays: number;
      evidenceReference: string;
    }) =>
      client.request<{ id: string }>("/admin/finance/policies", {
        method: "POST",
        body,
      }),
  };
}
export function recordFilesApi(client: ApiClient) {
  return {
    /** The patient's consultations, newest first. */
    timeline: (offset = 0) =>
      client.request<HistoryPage<ConsultationRecord>>(
        `/records/timeline?offset=${offset}`,
      ),
    /** Reviewed clinical documents and attached files for one consultation (patients never see drafts). */
    consultation: (consultationId: string, offset = 0) =>
      client.request<{
        artifacts: HistoryPage<ClinicalArtifact>;
        files: HistoryPage<RecordFile>;
      }>(
        `/records/consultations/${encodeURIComponent(consultationId)}?offset=${offset}`,
      ),
    upload: (
      consultationId: string,
      body: { idempotencyKey: string; contentBase64: string },
    ) =>
      client.request<RecordFile>(
        `/records/consultations/${encodeURIComponent(consultationId)}/files`,
        { method: "POST", body },
      ),
    delete: (consultationId: string, id: string) =>
      client.request<{ deleted: true }>(
        `/records/consultations/${encodeURIComponent(consultationId)}/files/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
    // Download is binary: use authenticated fetch and a temporary browser Blob URL, never a vendor URL.
    downloadPath: (consultationId: string, id: string) =>
      `/records/consultations/${encodeURIComponent(consultationId)}/files/${encodeURIComponent(id)}`,
  };
}
export function safeguardsApi(client: ApiClient) {
  return {
    list: (consultationId: string) =>
      client.request<{ items: SafetyAssessment[] }>(
        `/clinical/safeguards/consultations/${encodeURIComponent(consultationId)}/assessments`,
      ),
    assess: (
      consultationId: string,
      body: {
        protocolId: string;
        answers: Record<string, unknown>;
        risk: SafetyAssessment["risk"];
      },
    ) =>
      client.request<SafetyAssessment>(
        `/clinical/safeguards/consultations/${encodeURIComponent(consultationId)}/assessments`,
        { method: "POST", body },
      ),
    resolve: (
      consultationId: string,
      id: string,
      body: { version: number; resolution: string },
    ) =>
      client.request<SafetyAssessment>(
        `/clinical/safeguards/consultations/${encodeURIComponent(consultationId)}/assessments/${encodeURIComponent(id)}/resolve`,
        { method: "POST", body },
      ),
  };
}
/** Payment details shown with a refund, dispute or flagged payment. No patient or clinical details. */
export interface FinancePaymentSummary {
  paymentId: string;
  provider: "paystack" | "whop" | "wallet";
  amountMinor: number;
  currency: "NGN";
  paymentStatus: "pending" | "paid" | "paid_unallocated" | "review_required";
  paidAt: string | null;
  purpose: "booking" | "pharmacy" | "equipment";
  organizationName: string;
  settlementStatus: "held" | "approved" | "paid" | "blocked" | null;
}
export interface RefundCase extends FinancePaymentSummary {
  id: string;
  status: "requested" | "approved" | "rejected" | "processing" | "completed" | "failed";
  version: number;
  createdAt: string;
  updatedAt: string;
  evidenceReference: string | null;
  externalReference: string | null;
  providerRefundId: string | null;
  reviewedBy: string | null;
  completedBy: string | null;
}
export interface DisputeCase extends FinancePaymentSummary {
  id: string;
  status: "open" | "won" | "lost";
  version: number;
  category: string | null;
  dueAt: string | null;
  createdAt: string;
  resolvedAt: string | null;
  resolutionReference: string | null;
  providerDisputeId: string;
}
export interface FlaggedPayment extends FinancePaymentSummary {
  createdAt: string;
  events: string[];
}
/** Finance staff: refunds, disputes and payments flagged for review. */
export function adminFinanceApi(client: ApiClient) {
  const e = encodeURIComponent;
  const post = <T>(path: string, body: unknown = {}) =>
    client.request<T>(path, { method: "POST", body });
  return {
    refunds: (offset = 0) =>
      client.request<HistoryPage<RefundCase>>(
        `/admin/finance/refunds?offset=${offset}`,
      ),
    /** approved / rejected by one admin; completed (done outside Health Aid) by a different admin. */
    reviewRefund: (
      id: string,
      body: {
        status: "approved" | "rejected" | "completed";
        evidenceReference: string;
        externalReference: string;
      },
    ) => post<RefundCase>(`/admin/finance/refunds/${e(id)}/review`, body),
    /** Sends an approved Paystack refund. Must be a different admin from the approver. */
    sendRefund: (id: string, version: number) =>
      post<{ id: string; status: RefundCase["status"]; version: number }>(
        `/admin/finance/refunds/${e(id)}/send`,
        { version },
      ),
    checkRefund: (id: string) =>
      post<{ id: string; status: RefundCase["status"]; version: number }>(
        `/admin/finance/refunds/${e(id)}/check`,
      ),
    disputes: (offset = 0) =>
      client.request<HistoryPage<DisputeCase>>(
        `/admin/finance/disputes?offset=${offset}`,
      ),
    resolveDispute: (
      id: string,
      body: { version: number; outcome: "won" | "lost"; evidenceReference: string },
    ) =>
      post<{ id: string; status: string }>(
        `/admin/finance/disputes/${e(id)}/resolve`,
        body,
      ),
    flagged: (offset = 0) =>
      client.request<HistoryPage<FlaggedPayment>>(
        `/admin/finance/flagged?offset=${offset}`,
      ),
    /** Asks the provider again about a payment (queues a fresh check). */
    reconcile: (paymentId: string) =>
      post<{ queued: true }>(`/admin/finance/payments/${e(paymentId)}/reconcile`),
  };
}
