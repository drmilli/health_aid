// Test mode only (the API's SIGN_IN_TEST_EMAILS): the sign-in code returned for a test address,
// carried from the email step to the code step in memory. Never written to storage or the URL.
let current: string | null = null;
const listeners = new Set<() => void>();

export const testCode = {
  get: (): string | null => current,
  set: (value: string | null) => {
    current = value;
    listeners.forEach((listener) => listener());
  },
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
