import type { ApiClient } from "./client";

// Mirrors apps/api/src/modules/auth. Replace with generated types once
// response DTOs are documented in docs/api/openapi.json.

export interface RequestOtpInput {
  email: string;
}
export interface VerifyOtpInput {
  email: string;
  code: string;
}
export interface SessionResponse {
  accessToken: string;
  expiresIn: number;
  userId: string;
}

export function authApi(client: ApiClient) {
  return {
    requestEmailOtp: (input: RequestOtpInput) =>
      client.request<{ message: string }>("/auth/email/request-otp", {
        method: "POST",
        body: input,
        auth: false,
        withCredentials: true,
      }),
    verifyEmailOtp: (input: VerifyOtpInput) =>
      client.request<SessionResponse & { next: string }>("/auth/email/verify-otp", {
        method: "POST",
        body: input,
        auth: false,
        withCredentials: true,
      }),
    /** Callers must serialize refresh calls: a replayed refresh token revokes the session. */
    refresh: () =>
      client.request<SessionResponse>("/auth/refresh", {
        method: "POST",
        body: {},
        auth: false,
        withCredentials: true,
      }),
    logout: () =>
      client.request<void>("/auth/logout", { method: "POST", body: {}, withCredentials: true }),
  };
}
