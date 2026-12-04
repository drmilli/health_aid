import { ApiError, type ApiErrorBody, type ApiErrorCode } from "./errors";

export interface ApiClientOptions {
  /** Base URL including the version prefix, e.g. http://localhost:4000/v1 */
  baseUrl: string;
  /** Returns the in-memory access token, if any. Never persist tokens in storage or URLs. */
  getAccessToken?: () => string | null;
  /** Called once when a request returns 401; return a fresh token to retry, or null. */
  onUnauthorized?: () => Promise<string | null>;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Send the access token. Defaults to true. */
  auth?: boolean;
  /** Include cookies (needed for /auth routes that use the refresh cookie). */
  withCredentials?: boolean;
  /** Required by the API on payment and order creation. */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface ApiClient {
  request<T>(path: string, options?: RequestOptions): Promise<T>;
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");

  async function send<T>(path: string, req: RequestOptions, token: string | null): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (req.body !== undefined) headers["Content-Type"] = "application/json";
    if (req.auth !== false && token) headers.Authorization = `Bearer ${token}`;
    if (req.idempotencyKey) headers["Idempotency-Key"] = req.idempotencyKey;

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method: req.method ?? "GET",
        headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        credentials: req.withCredentials ? "include" : "omit",
        cache: "no-store",
        signal: req.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      throw new ApiError(0, "NETWORK_ERROR", "Unable to reach Health Aid. Check your connection.");
    }

    if (response.status === 204) return undefined as T;
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const body = payload as Partial<ApiErrorBody> | null;
      const code: ApiErrorCode = body?.error?.code ?? "INTERNAL_ERROR";
      throw new ApiError(
        response.status,
        code,
        body?.error?.message ?? "Unable to process request",
        body?.error?.details ?? {},
      );
    }
    return payload as T;
  }

  return {
    async request<T>(path: string, req: RequestOptions = {}): Promise<T> {
      const token = options.getAccessToken?.() ?? null;
      try {
        return await send<T>(path, req, token);
      } catch (error) {
        const retryable =
          error instanceof ApiError && error.status === 401 && req.auth !== false && options.onUnauthorized;
        if (!retryable) throw error;
        const fresh = await options.onUnauthorized!();
        if (!fresh) throw error;
        return send<T>(path, req, fresh);
      }
    },
  };
}
