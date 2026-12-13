import { paymentsApi } from "@health-aid/types";
import { apiClient } from "@/lib/api";

const payments = paymentsApi(apiClient);
let cached: Promise<"paystack" | "whop"> | null = null;

/** The payment provider the API has switched on (Whop or Paystack), asked once per page load. */
export function checkoutProvider(): Promise<"paystack" | "whop"> {
  cached ??= payments
    .provider()
    .then((answer) => answer.provider)
    .catch(() => {
      cached = null;
      return "whop" as const;
    });
  return cached;
}
