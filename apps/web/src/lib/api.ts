import { authApi, createApiClient, healthApi, notificationsApi, supportApi, usersApi } from "@health-aid/types";
import { tokenStore } from "@/features/auth/token-store";
import { env } from "./env";

/** The only way the patient app talks to the backend (ENGINEERING.md folder rule 4). */
export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  getAccessToken: tokenStore.get,
  onUnauthorized: () => tokenStore.refresh(),
});

export const api = {
  auth: authApi(apiClient),
  users: usersApi(apiClient),
  health: healthApi(apiClient),
  notifications: notificationsApi(apiClient),
  support: supportApi(apiClient),
};
