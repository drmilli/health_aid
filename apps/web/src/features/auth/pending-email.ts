// Keeps the email between the sign-in and verify steps without putting it in the URL.
// sessionStorage holds only the email address, never codes or tokens.
const KEY = "health_aid_pending_email";

export const pendingEmail = {
  get: (): string | null => (typeof window === "undefined" ? null : sessionStorage.getItem(KEY)),
  set: (email: string) => sessionStorage.setItem(KEY, email),
  clear: () => sessionStorage.removeItem(KEY),
};

/** Only allow same-site relative redirects (blocks //evil.example and absolute URLs). */
export function safeNext(value: string | null, fallback = "/dashboard"): string {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\") ? value : fallback;
}
