import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
const field = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9_]{0,49}$/),
    label: z.string().min(1).max(200),
    type: z.enum(["text", "boolean", "number", "choice"]),
    required: z.boolean(),
    options: z.array(z.string().min(1).max(100)).min(1).max(30).optional(),
  })
  .strict();
const schema = z
  .array(field)
  .min(1)
  .max(50)
  .refine((fields) => new Set(fields.map((f) => f.id)).size === fields.length)
  .refine((fields) => fields.every((f) => f.type !== "choice" || f.options));
export function intakeFields(value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}
export function validateAnswers(
  fields: unknown,
  answers: Record<string, unknown>,
) {
  const definitions = intakeFields(fields);
  if (Object.keys(answers).some((id) => !definitions.some((f) => f.id === id)))
    throw new BadRequestException();
  for (const f of definitions) {
    const value = answers[f.id];
    if (value === undefined) {
      if (f.required) throw new BadRequestException();
      continue;
    }
    if (
      f.type === "text" &&
      (typeof value !== "string" ||
        value.length > 2000 ||
        (f.required && !value.trim()))
    )
      throw new BadRequestException();
    if (f.type === "boolean" && typeof value !== "boolean")
      throw new BadRequestException();
    if (
      f.type === "number" &&
      (typeof value !== "number" || !Number.isFinite(value))
    )
      throw new BadRequestException();
    if (
      f.type === "choice" &&
      (typeof value !== "string" || !f.options?.includes(value))
    )
      throw new BadRequestException();
  }
}
