import type { ApiClient } from "./client";

export interface AiStatus {
  /** False until a model, an enabled policy and real-data use are all configured. */
  available: boolean;
  consentVersion: string | null;
  consented: boolean;
}

export interface AiSpecialty {
  id: string;
  name: string;
  category: "clinical" | "wellness";
  scope_description: string;
}

/** Returned instead of results when the server detects red-flag symptoms. The model is not called. */
export interface AiEmergency {
  aiAssisted: false;
  route: "emergency";
  instructions: string;
}

export type AiGuidance =
  | (AiEmergency & { specialties: [] })
  | { aiAssisted: true; notDiagnosis: true; specialties: AiSpecialty[]; emergencyInstructions: string };

export function aiApi(client: ApiClient) {
  return {
    status: () => client.request<AiStatus>("/ai/status"),
    consent: (version: string, active: boolean) =>
      client.request<{ version: string; active: boolean }>("/ai/consent", { method: "PUT", body: { version, active } }),
    guidance: (question: string, emergency = false) =>
      client.request<AiGuidance>("/ai/guidance", { method: "POST", body: { question, emergency } }),
  };
}
