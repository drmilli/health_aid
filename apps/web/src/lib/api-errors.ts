import { isApiError } from "@health-aid/types";

/** Plain-language messages for account and settings API errors. Never surfaces server internals. */
export function apiErrorMessage(error: unknown): string {
  if (!isApiError(error)) return "Something went wrong. Please try again.";
  switch (error.code) {
    case "CONFLICT":
      return "This was changed somewhere else. We've reloaded your details; please review and try again.";
    case "INVALID_REQUEST":
      return "Please check the highlighted details and try again.";
    case "RATE_LIMITED":
      return "Too many requests. Please wait a moment and try again.";
    case "NETWORK_ERROR":
      return "We couldn't reach Health Aid. Check your connection and try again.";
    case "UNAUTHENTICATED":
      return "Your session has ended. Please sign in again.";
    default:
      return "Something went wrong. Please try again.";
  }
}
