import type { ApiClient } from "./client";

export function healthApi(client: ApiClient) {
  return {
    live: () => client.request<{ status: string }>("/health/live", { auth: false }),
    ready: () => client.request<{ status: string }>("/health/ready", { auth: false }),
  };
}
