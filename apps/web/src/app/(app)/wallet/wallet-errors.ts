import { isApiError } from "@health-aid/types";

/** Plain-language message for a failed wallet action. Never surfaces server details. */
export function walletErrorMessage(error: unknown): string {
  const code = isApiError(error) ? error.code : undefined;
  if (code === "CONFLICT") return "This top-up can't go ahead. Wallet top-ups may be switched off, or this amount would take you over your wallet limit. You haven't been charged.";
  if (code === "SERVICE_UNAVAILABLE") return "Top-ups aren't available right now. Please try again shortly. You haven't been charged.";
  if (code === "FORBIDDEN") return "Please finish setting up your profile before topping up.";
  if (code === "NETWORK_ERROR") return "We couldn't reach Health Aid. Check your connection and try again.";
  return "Something went wrong. Please try again.";
}
