import { BadRequestException } from "@nestjs/common";
import { z } from "zod";
const text = z.string().trim().min(1).max(10000),
  short = z.string().trim().min(1).max(300);
const medication = z
  .object({
    code: z.string().regex(/^[A-Za-z0-9_-]{1,60}$/),
    dose: short,
    route: short,
    frequency: short,
    duration: short,
    quantity: z.number().int().min(1).max(1000),
  })
  .strict();
const schemas: Record<string, z.ZodType> = {
  note: z.object({ text }).strict(),
  summary: z.object({ text }).strict(),
  care_plan: z
    .object({ goals: z.array(short).min(1).max(20), instructions: text })
    .strict(),
  follow_up: z
    .object({
      scheduledAt: z.iso.datetime({ offset: true }),
      instructions: text,
    })
    .strict(),
  prescription: z
    .object({ items: z.array(medication).min(1).max(20), instructions: text })
    .strict(),
  test_request: z
    .object({ tests: z.array(short).min(1).max(20), reason: text })
    .strict(),
  referral: z.object({ targetOrganizationId: z.uuid(), reason: text }).strict(),
};
export function clinicalContent(kind: string, content: unknown) {
  const result = schemas[kind]?.safeParse(content);
  if (!result?.success) throw new BadRequestException();
  if (
    kind === "follow_up" &&
    Date.parse((result.data as { scheduledAt: string }).scheduledAt) <=
      Date.now()
  )
    throw new BadRequestException();
  return result.data;
}
