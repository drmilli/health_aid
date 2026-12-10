import type { ApiClient } from "./client";
import type { HistoryPage } from "./users";
export type ConsultationMode = "video" | "audio" | "chat";
export interface IntakeField {
  id: string;
  label: string;
  type: "text" | "boolean" | "number" | "choice";
  required: boolean;
  options?: string[];
}
export interface IntakeForm {
  id: string;
  specialty: string;
  version: string;
  fields: IntakeField[];
  created_at: string;
}
export interface JoinConsultationInput {
  serviceId: string;
  bookingId?: string;
  requestKey: string;
  intakeFormId: string;
  answers: Record<string, string | number | boolean>;
  consentVersion: string;
  accepted: true;
  mode: ConsultationMode;
}
export interface Consultation {
  id: string;
  state: "queued" | "waiting" | "active" | "completed" | "cancelled";
  version: number;
  mode: ConsultationMode;
  serviceId: string;
  bookingId: string | null;
  expiresAt: string;
  createdAt: string;
}
/** A consultation in the patient's own timeline, with the clinician's public listing details. */
export interface ConsultationRecord extends Consultation {
  providerName: string;
  specialty: string;
}
export interface ConsultationDetail extends Consultation {
  intakeAnswers: Record<string, unknown>;
  /** Only for the assigned clinician (accepted or in-progress visit); null if the patient has no profile. */
  patient?: { firstName: string; lastName: string } | null;
  presence: {
    self: boolean;
    connection: "connected" | "reconnecting" | "disconnected";
    mode: ConsultationMode;
    updated_at: string;
    fresh: boolean;
  }[];
}
export interface ChatMessage {
  id: string;
  consultation_id: string;
  sender_user_id: string;
  client_message_id: string;
  body: string;
  created_at: string;
}
export type ClinicalDraft =
  | { kind: "note" | "summary"; content: { text: string } }
  | { kind: "care_plan"; content: { goals: string[]; instructions: string } }
  | {
      kind: "follow_up";
      content: { scheduledAt: string; instructions: string };
    }
  | { kind: "test_request"; content: { tests: string[]; reason: string } }
  | {
      kind: "referral";
      content: { targetOrganizationId: string; reason: string };
    }
  | {
      kind: "prescription";
      content: {
        items: {
          code: string;
          dose: string;
          route: string;
          frequency: string;
          duration: string;
          quantity: number;
        }[];
        instructions: string;
      };
    };
export interface ClinicalArtifact {
  id: string;
  consultation_id: string;
  kind: ClinicalDraft["kind"];
  content: Record<string, unknown>;
  status: "draft" | "reviewed";
  version: number;
  author_user_id: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}
const e = encodeURIComponent;
export function telehealthApi(client: ApiClient) {
  return {
    createForm: (body: Omit<IntakeForm, "id" | "created_at">) =>
      client.request<IntakeForm>("/telehealth/intake-forms", {
        method: "POST",
        body,
      }),
    forms: (serviceId: string) =>
      client.request<{ items: IntakeForm[] }>(
        `/telehealth/intake-forms/${e(serviceId)}`,
      ),
    join: (body: JoinConsultationInput) =>
      client.request<Consultation>("/telehealth/consultations", {
        method: "POST",
        body,
      }),
    mine: (offset = 0) =>
      client.request<HistoryPage<ConsultationRecord>>(
        `/telehealth/me?offset=${offset}`,
      ),
    queue: (offset = 0) =>
      client.request<
        HistoryPage<{
          id: string;
          state: Consultation["state"];
          version: number;
          created_at: string;
          expires_at: string;
        }>
      >(`/telehealth/queue?offset=${offset}`),
    detail: (id: string) =>
      client.request<ConsultationDetail>(`/telehealth/consultations/${e(id)}`),
    transition: (
      id: string,
      version: number,
      action: "claim" | "start" | "complete" | "cancel",
    ) =>
      client.request<Consultation>(
        `/telehealth/consultations/${e(id)}/transition`,
        { method: "POST", body: { version, action } },
      ),
    presence: (
      id: string,
      connection: "connected" | "reconnecting" | "disconnected",
      mode: ConsultationMode,
    ) =>
      client.request<{
        accepted: true;
        reconnectAfterSeconds: number;
        refreshPresenceAfterSeconds: number;
        fallbackModes: string[];
      }>(`/telehealth/consultations/${e(id)}/presence`, {
        method: "POST",
        body: { connection, mode },
      }),
    roomToken: (id: string, mode: "video" | "audio") =>
      client.request<{
        url: string;
        token: string;
        expiresAt: number;
        renewAfterSeconds: number;
        mode: "video" | "audio";
      }>(`/telehealth/consultations/${e(id)}/room-token`, {
        method: "POST",
        body: { mode },
      }),
    messages: (id: string, offset = 0) =>
      client.request<HistoryPage<ChatMessage>>(
        `/telehealth/consultations/${e(id)}/messages?offset=${offset}`,
      ),
    sendMessage: (id: string, clientMessageId: string, body: string) =>
      client.request<ChatMessage>(
        `/telehealth/consultations/${e(id)}/messages`,
        { method: "POST", body: { clientMessageId, body } },
      ),
  };
}
export function clinicalApi(client: ApiClient) {
  const path = (id: string) => `/clinical/consultations/${e(id)}/artifacts`;
  return {
    list: (id: string, offset = 0) =>
      client.request<HistoryPage<ClinicalArtifact>>(
        `${path(id)}?offset=${offset}`,
      ),
    draft: (id: string, body: ClinicalDraft) =>
      client.request<ClinicalArtifact>(path(id), { method: "POST", body }),
    update: (
      id: string,
      artifactId: string,
      body: ClinicalDraft & { version: number },
    ) =>
      client.request<ClinicalArtifact>(`${path(id)}/${e(artifactId)}`, {
        method: "PUT",
        body,
      }),
    review: (id: string, artifactId: string, version: number) =>
      client.request<ClinicalArtifact>(`${path(id)}/${e(artifactId)}/review`, {
        method: "POST",
        body: { version, reviewed: true },
      }),
    /** The signed-in clinician's prescribing permission and the medicines they can prescribe. */
    prescribing: () =>
      client.request<{ enabled: boolean; formulary: { code: string; name: string; strength: string }[] }>(
        "/clinical/prescribing/me",
      ),
    /** Admin: a clinician's prescribing permission (by the clinician's user id). */
    prescribingScope: (providerUserId: string) =>
      client.request<{
        enabled: boolean;
        evidenceReference: string | null;
        updatedAt: string | null;
      }>(`/clinical/prescribing-scopes/${e(providerUserId)}`),
    /** Admin: the whole medicine list, switched-off entries included. */
    formularyList: () =>
      client.request<{ items: FormularyEntry[] }>("/clinical/formulary"),
    setPrescribingScope: (
      providerUserId: string,
      enabled: boolean,
      evidenceReference: string,
    ) =>
      client.request<{ enabled: boolean }>(
        `/clinical/prescribing-scopes/${e(providerUserId)}`,
        { method: "PUT", body: { enabled, evidenceReference } },
      ),
    setFormulary: (
      code: string,
      body: {
        name: string;
        strength: string;
        enabled: boolean;
        restricted: boolean;
        evidenceReference: string;
      },
    ) =>
      client.request<{ code: string; enabled: boolean }>(
        `/clinical/formulary/${e(code)}`,
        { method: "PUT", body },
      ),
  };
}
export interface FormularyEntry {
  code: string;
  name: string;
  strength: string;
  enabled: boolean;
  evidenceReference: string;
  updatedAt: string;
}
