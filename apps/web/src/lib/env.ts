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

export const env = {
  apiBaseUrl: withVersion(configured || fallback),
  /** Version of the approved data-processing consent text; must match the API's DATA_PROCESSING_CONSENT_VERSION. */
  consentVersion: process.env.NEXT_PUBLIC_DATA_PROCESSING_CONSENT_VERSION || null,
  /** Version of the approved telehealth consent text shown before a visit; must match the API's TELEHEALTH_CONSENT_VERSION. */
  telehealthConsentVersion: process.env.NEXT_PUBLIC_TELEHEALTH_CONSENT_VERSION || null,
} as const;
