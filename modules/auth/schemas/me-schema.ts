import { z } from "zod";

const meSchema = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string().email(), emailVerified: z.boolean(), image: z.string().nullable() }),
  session: z.object({ id: z.string(), expiresAt: z.string().datetime() }),
  workspaceId: z.string().nullable(),
  patient: z.object({ id: z.string(), clinicId: z.string(), patientNumber: z.string(), firstName: z.string(), lastName: z.string(), mobile: z.string().nullable(), onboardingStatus: z.enum(["ACCOUNT_CREATED", "AGREEMENT_ACCEPTED", "COMPLETED"]), clinic: z.object({ name: z.string(), timezone: z.string() }) }).nullable(),
});
type Me = z.infer<typeof meSchema>;

export { meSchema };
export type { Me };
