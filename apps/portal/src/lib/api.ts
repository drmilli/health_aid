import { createApiClient, healthApi } from "@health-aid/types";
import { env } from "./env";

// Staff authentication (MFA) is not implemented in the API yet; add getAccessToken
// and onUnauthorized here when it is.
export const apiClient = createApiClient({ baseUrl: env.apiBaseUrl });

export const api = {
  health: healthApi(apiClient),
};
