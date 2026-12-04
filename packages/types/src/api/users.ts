import type { ApiClient } from "./client";

export type Gender = "female" | "male" | "other" | "prefer_not_to_say";

/** Mirrors `Profile` in apps/api/src/modules/users/users.repository.ts. */
export interface UserProfile {
  version: number;
  /** Patient-reported; an empty list does not establish no known allergies/conditions. */
  allergies: string[];
  chronicConditions: string[];
  firstName: string;
  lastName: string;
  /** Unverified contact number; not a login identity. */
  phoneNumber: string;
  phoneVerified: boolean;
  dateOfBirth: string | null;
  gender: Gender | null;
  city: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
}

export interface CurrentUser {
  id: string;
  email: string;
  onboardingRequired: boolean;
  profile: UserProfile | null;
}

export interface CompleteProfileInput {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  dateOfBirth?: string;
  gender?: Gender;
  city?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  consentVersion: string;
  dataProcessingConsent: true;
}

export type UpdateProfileInput = Partial<
  Omit<UserProfile, "phoneVerified" | "version">
> & { version: number };
export interface ConsentHistoryEntry {
  id: string;
  type: "data_processing" | "telehealth" | "data_sharing";
  version: string;
  grantedAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
}
export interface PrivacyRequest {
  id: string;
  type: "export" | "deletion";
  status: "pending" | "cancelled" | "completed" | "rejected";
  createdAt: string;
  updatedAt: string;
}
export interface HistoryPage<T> {
  items: T[];
  offset: number;
  limit: number;
}

export function usersApi(client: ApiClient) {
  return {
    update: (input: UpdateProfileInput) =>
      client.request<{ version: number }>("/users/me", {
        method: "PATCH",
        body: input,
      }),
    consents: (offset = 0) =>
      client.request<HistoryPage<ConsentHistoryEntry>>(
        `/users/me/consents?offset=${offset}`,
      ),
    grantDataProcessingConsent: (consentVersion: string) =>
      client.request<{ id: string; version: string }>(
        "/users/me/consents/data-processing",
        { method: "POST", body: { consentVersion, accepted: true } },
      ),
    revokeConsent: (id: string) =>
      client.request<void>(`/users/me/consents/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    privacyRequests: (offset = 0) =>
      client.request<HistoryPage<PrivacyRequest>>(
        `/users/me/privacy-requests?offset=${offset}`,
      ),
    requestPrivacy: (type: PrivacyRequest["type"]) =>
      client.request<Omit<PrivacyRequest, "updatedAt">>(
        "/users/me/privacy-requests",
        { method: "POST", body: { type } },
      ),
    cancelPrivacyRequest: (id: string) =>
      client.request<void>(
        `/users/me/privacy-requests/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
    me: () => client.request<CurrentUser>("/users/me"),
    completeOnboarding: (input: CompleteProfileInput) =>
      client.request<{ onboardingRequired: false }>("/users/me/onboarding", {
        method: "POST",
        body: input,
      }),
  };
}
