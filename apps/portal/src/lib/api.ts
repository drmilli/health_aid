import { adminFinanceApi, adminOperationsApi, clinicalApi, createApiClient, diagnosticsApi, directoryApi, healthApi, providerScheduleApi, recordFilesApi, reviewsApi, staffAuthApi, telehealthApi, workspaceApi } from "@health-aid/types";
import { tokenStore } from "@/features/auth/token-store";
import { env } from "./env";

/** The only way the portal talks to the backend. The API enforces roles, MFA and consent on every call. */
export const apiClient = createApiClient({
  baseUrl: env.apiBaseUrl,
  getAccessToken: tokenStore.get,
  onUnauthorized: () => tokenStore.refresh(),
});

export const api = {
  health: healthApi(apiClient),
  staffAuth: staffAuthApi(apiClient),
  telehealth: telehealthApi(apiClient),
  clinical: clinicalApi(apiClient),
  records: recordFilesApi(apiClient),
  directory: directoryApi(apiClient),
  admin: adminOperationsApi(apiClient),
  schedule: providerScheduleApi(apiClient),
  finance: adminFinanceApi(apiClient),
  reviews: reviewsApi(apiClient),
  workspace: workspaceApi(apiClient),
  diagnostics: diagnosticsApi(apiClient),
};
