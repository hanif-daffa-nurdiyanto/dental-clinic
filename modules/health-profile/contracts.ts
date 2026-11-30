import { z } from "zod";
import { healthAnswersSchema } from "@/modules/onboarding/contracts";
import { healthInputSchema, healthProfileDtoSchema } from "@/modules/onboarding/health-contracts";

const emergencyContactSchema = z.object({ name: z.string().trim().min(1).max(200), relationship: z.string().trim().min(1).max(100), phone: z.string().trim().min(7).max(40).regex(/^\+?[0-9 ()\-.]+$/).refine((value) => value.replace(/\D/g, "").length >= 7 && value.replace(/\D/g, "").length <= 15) }).strict();
const requestFields = { expectedVersion: z.number().int().positive(), requestKey: z.string().uuid() };
const updateHealthProfileSchema = z.discriminatedUnion("kind", [
  z.object({ ...requestFields, kind: z.literal("answers"), answers: healthAnswersSchema }).strict(),
  z.object({ ...requestFields, kind: z.literal("contact"), contact: emergencyContactSchema.nullable() }).strict(),
]).superRefine((input, context) => {
  if (input.kind !== "answers") return;
  const validation = healthInputSchema.safeParse({ answers: input.answers, expectedVersion: input.expectedVersion, action: "finish" });
  if (!validation.success) for (const issue of validation.error.issues) context.addIssue({ code: "custom", path: issue.path, message: issue.message });
});
type HealthProfileData = z.infer<typeof healthProfileDtoSchema>;
type UpdateHealthProfileInput = z.infer<typeof updateHealthProfileSchema>;

export { emergencyContactSchema, updateHealthProfileSchema, healthProfileDtoSchema };
export type { HealthProfileData, UpdateHealthProfileInput };
