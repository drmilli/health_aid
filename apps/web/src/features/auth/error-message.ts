import { isApiError } from "@health-aid/types";

/** Plain-language messages for API errors. Never surfaces server internals. */
export function authErrorMessage(error: unknown): string {
  if (!isApiError(error)) return "Something went wrong. Please try again.";
  switch (error.code) {
    case "UNAUTHENTICATED":
      return "That code is incorrect or has expired. Check your email or request a new code.";
    case "RATE_LIMITED":
      return "Too many attempts. Please wait a little and try again.";
    case "INVALID_REQUEST":
      return "Please check your details and try again.";
    case "FORBIDDEN":
      return "Sign-in isn't allowed from this site. Please use the official Health Aid app.";
    case "CONFLICT":
      return "Your profile is already set up.";
    case "NETWORK_ERROR":
      return "We couldn't reach Health Aid. Check your connection and try again.";
    case "SERVICE_UNAVAILABLE":
      return "Sign-in is temporarily unavailable. Please try again later.";
    default:
      return "Something went wrong. Please try again.";
  }
}
