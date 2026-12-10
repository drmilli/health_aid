import { NextResponse, type NextRequest } from "next/server";

/**
 * Passes the browser's /v1 API calls on to the API, so the patient app and its API look like one
 * site to the browser (which then accepts the API's sign-in cookie). Runs on the server only.
 *
 * With API_PROXY_SECRET set (server-only, also set on the API), the visitor's address goes along
 * with the secret, so the API's rate limits apply per visitor rather than to this host.
 */
// Self-contained on purpose: Proxy shouldn't rely on shared modules. Mirrors src/lib/env.ts.
function apiUrl(): URL | null {
  if (process.env.NEXT_PUBLIC_API_PROXY === "false") return null;
  const configured = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000/v1").trim().replace(/\/+$/, "");
  try {
    return new URL(/^https?:\/\/[^/]+$/.test(configured) ? `${configured}/v1` : configured);
  } catch {
    return null;
  }
}

export function proxy(request: NextRequest) {
  const api = apiUrl();
  if (!api) return NextResponse.next();
  const prefix = api.pathname.replace(/\/+$/, "");
  const path = request.nextUrl.pathname;
  if (!(path === prefix || path.startsWith(`${prefix}/`))) return NextResponse.next();

  const target = new URL(`${path}${request.nextUrl.search}`, api.origin);
  const headers = new Headers(request.headers);
  // Never let a browser supply these itself.
  headers.delete("x-health-aid-proxy-secret");
  headers.delete("x-health-aid-client-ip");
  const secret = process.env.API_PROXY_SECRET;
  // On Vercel, x-forwarded-for is set by Vercel itself; its first entry is the visitor.
  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (secret && visitor) {
    headers.set("x-health-aid-proxy-secret", secret);
    headers.set("x-health-aid-client-ip", visitor);
  }
  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = { matcher: "/v1/:path*" };
