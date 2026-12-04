import { z } from "zod";

// Mirrors apps/api/src/modules/auth/dto/auth.dto.ts. The backend remains the authority.
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

export const otpCodeSchema = z.string().regex(/^\d{6}$/, "Enter the 6-digit code");

export const requestOtpSchema = z.object({ email: emailSchema });
export const verifyOtpSchema = z.object({ email: emailSchema, code: otpCodeSchema });

export type RequestOtpValues = z.infer<typeof requestOtpSchema>;
export type VerifyOtpValues = z.infer<typeof verifyOtpSchema>;
