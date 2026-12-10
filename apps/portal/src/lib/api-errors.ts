import { isApiError } from "@health-aid/types";

/** Plain messages for staff screens. Never surfaces server internals. `overrides` replaces the visit-focused wording per error code. */
export function apiErrorMessage(error: unknown, overrides: Partial<Record<string, string>> = {}): string {
  if (!isApiError(error)) return "Something went wrong. Please try again.";
  const override = overrides[error.code];
  if (override) return override;
  switch (error.code) {
    case "CONFLICT":
      return "This visit changed in the meantime. It has been reloaded; please check and try again.";
    case "FORBIDDEN":
      return "You can't do this for this visit, for example because it has ended or the patient's consent no longer applies.";
    case "NOT_FOUND":
      return "This visit isn't available to you.";
    case "INVALID_REQUEST":
      return "Please check the details and try again.";
    case "RATE_LIMITED":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "SERVICE_UNAVAILABLE":
      return "This isn't available right now. Please try again shortly.";
    case "NETWORK_ERROR":
      return "We couldn't reach Health Aid. Check your connection and try again.";
    case "UNAUTHENTICATED":
      return "Your session has ended. Please sign in again.";
    default:
      return "Something went wrong. Please try again.";
  }
}
