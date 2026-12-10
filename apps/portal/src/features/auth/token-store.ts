import { createApiClient, staffAuthApi } from "@health-aid/types";
import { env } from "@/lib/env";

// Client-side only. The access token lives in memory and is never written to storage, cookies
// or URLs; the HttpOnly staff refresh cookie restores it after a reload.
let accessToken: string | null = null;
let inflight: Promise<string | null> | null = null;

const refreshApi = staffAuthApi(createApiClient({ baseUrl: env.apiBaseUrl }));

export const tokenStore = {
  get: (): string | null => accessToken,
  set: (token: string | null): void => {
    accessToken = token;
  },
  /** Serialized: replaying a used refresh token revokes the session. */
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
