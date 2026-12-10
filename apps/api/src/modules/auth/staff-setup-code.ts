import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

// No 0/O/1/I/L, so codes read aloud or copied by hand survive.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A new one-time setup code, e.g. "K7QM-2XRA-P9TD" (about 70 bits). */
export function newSetupCode(): string {
  // randomInt is uniform, so every character is equally likely.
  const chars = Array.from(
    { length: 14 },
    () => ALPHABET[randomInt(ALPHABET.length)],
  ).join("");
  return `${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 14)}`;
}

export function normalizeSetupCode(code: string): string {
  return code.replace(/[\s-]/g, "").toUpperCase();
}

/** Only this keyed hash is stored, bound to the staff member it was issued for. */
export function setupCodeHash(
  secret: string,
  userId: string,
  code: string,
): string {
  return createHmac("sha256", secret)
    .update(`staff-setup:${userId}:${normalizeSetupCode(code)}`)
    .digest("hex");
}

export function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a, "hex");
  const right = Buffer.from(b, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}
