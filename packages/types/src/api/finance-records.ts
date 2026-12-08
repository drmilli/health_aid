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
