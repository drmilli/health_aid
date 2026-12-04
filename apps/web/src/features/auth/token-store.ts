import { authApi, createApiClient } from "@health-aid/types";
import { env } from "@/lib/env";

// Client-side only. The access token lives in memory and is never written to
// localStorage, sessionStorage, cookies or URLs (docs/api/email-authentication.md).
let accessToken: string | null = null;
let inflight: Promise<string | null> | null = null;

const refreshApi = authApi(createApiClient({ baseUrl: env.apiBaseUrl }));

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
  },
  /**
   * Exchanges the HttpOnly refresh cookie for a new access token.
   * Calls are serialized: replaying a used refresh token revokes the session.
   */
  refresh(): Promise<string | null> {
    inflight ??= refreshApi
      .refresh()
      .then((session) => (accessToken = session.accessToken))
      .catch(() => (accessToken = null))
      .finally(() => {
        inflight = null;
      });
    return inflight;
  },
};
