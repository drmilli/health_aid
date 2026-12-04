// NEXT_PUBLIC_* values are inlined into browser bundles at build time: never put secrets here.
const fallback = "http://localhost:4000/v1";
const configured = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!configured && process.env.NODE_ENV === "production") {
  throw new Error("NEXT_PUBLIC_API_BASE_URL must be set for production builds");
}

export const env = {
  apiBaseUrl: configured || fallback,
  /**
   * Shows the workspaces with synthetic sample data so they can be explored before staff
   * sign-in (MFA) and the partner/provider/admin APIs exist. Must stay off for real deployments.
   */
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE === "true",
} as const;
