import { z } from "zod";

// Mirrors apps/api/src/modules/users/dto/profile.dto.ts.
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +2348012345678");

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((value) => (value ? value : undefined));

export const genderOptions = ["female", "male", "other", "prefer_not_to_say"] as const;

export const completeProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  phoneNumber: phoneSchema,
  dateOfBirth: z
    .iso.date("Use a valid date")
    .refine((value) => value <= new Date().toISOString().slice(0, 10), "Date of birth cannot be in the future")
    .optional(),
  gender: z.enum(genderOptions).optional(),
  city: optionalText(100),
  emergencyContactName: optionalText(100),
  emergencyContactPhone: phoneSchema.optional(),
  consentVersion: z.string().min(1).max(100),
  dataProcessingConsent: z.literal(true, "You must agree to continue"),
});

export type CompleteProfileValues = z.infer<typeof completeProfileSchema>;
