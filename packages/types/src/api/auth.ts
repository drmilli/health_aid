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
      client.request<{ message: string; testCode?: string }>("/auth/email/request-otp", {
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

/** Staff (portal) sign-in: emailed code, then a passkey. Uses its own refresh cookie. */
export interface StaffTicket {
  ticket: string;
  passkeyRegistered: boolean;
  expiresIn: number;
}
export interface StaffMe {
  userId: string;
  email: string;
  roles: string[];
}
export function staffAuthApi(client: ApiClient) {
  const post = <T>(path: string, body: unknown) =>
    client.request<T>(`/auth/staff${path}`, { method: "POST", body, auth: false, withCredentials: true });
  return {
    requestEmailOtp: (input: RequestOtpInput) => post<{ message: string; testCode?: string }>("/email/request-otp", input),
    verifyEmailOtp: (input: VerifyOtpInput) => post<StaffTicket>("/email/verify-otp", input),
    /** WebAuthn creation options (JSON) for a first passkey; needs the one-time setup code. */
    registrationOptions: (ticket: string, setupCode: string) =>
      post<Record<string, unknown>>("/passkeys/register/options", { ticket, setupCode }),
    register: (ticket: string, response: unknown) => post<SessionResponse>("/passkeys/register/verify", { ticket, response }),
    authenticationOptions: (ticket: string) => post<Record<string, unknown>>("/passkeys/authenticate/options", { ticket }),
    authenticate: (ticket: string, response: unknown) => post<SessionResponse>("/passkeys/authenticate/verify", { ticket, response }),
    /** Callers must serialize refresh calls: a replayed refresh token revokes the session. */
    refresh: () => post<SessionResponse>("/refresh", {}),
    me: () => client.request<StaffMe>("/auth/staff/me"),
    logout: () => client.request<void>("/auth/staff/logout", { method: "POST", body: {}, withCredentials: true }),
  };
}
