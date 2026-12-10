// NEXT_PUBLIC_* values are inlined into browser bundles at build time: never put secrets here.
const fallback = "http://localhost:4000/v1";
const configured = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!configured && process.env.NODE_ENV === "production") {
  throw new Error("NEXT_PUBLIC_API_BASE_URL must be set for production builds");
}

/** Adds the API's /v1 prefix when the address is just the server (e.g. https://api.example.com). */
function withVersion(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, "");
  return /^https?:\/\/[^/]+$/.test(trimmed) ? `${trimmed}/v1` : trimmed;
}

const absoluteApiUrl = withVersion(configured || fallback);

/**
 * In the browser, API calls go to this site's own /v1 path, and src/proxy.ts passes them on to the
 * API. The browser then sees one site, so it keeps the sign-in cookie. Server-side code calls the
 * API directly. Set NEXT_PUBLIC_API_PROXY=false to call the API directly from the browser too.
 */
const proxied = process.env.NEXT_PUBLIC_API_PROXY !== "false";

export const env = {
  apiBaseUrl: proxied && typeof window !== "undefined" ? new URL(absoluteApiUrl).pathname : absoluteApiUrl,
  /** The API's own address, for server-side code and the pass-through. */
  apiUrl: absoluteApiUrl,
  apiProxied: proxied,
  /** Version of the approved data-processing consent text; must match the API's DATA_PROCESSING_CONSENT_VERSION. */
  consentVersion: process.env.NEXT_PUBLIC_DATA_PROCESSING_CONSENT_VERSION || null,
  /** Version of the approved telehealth consent text shown before a visit; must match the API's TELEHEALTH_CONSENT_VERSION. */
  telehealthConsentVersion: process.env.NEXT_PUBLIC_TELEHEALTH_CONSENT_VERSION || null,
} as const;
