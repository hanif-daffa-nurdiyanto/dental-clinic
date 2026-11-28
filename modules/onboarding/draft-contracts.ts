import { z } from "zod";

const onboardingDraftDtoSchema = z.object({ version: z.number().int(), stage: z.enum(["ACCOUNT", "AGREEMENT", "HEALTH"]), account: z.object({ firstName: z.string().optional(), lastName: z.string().optional(), email: z.string().optional(), dateOfBirth: z.string().optional(), mobile: z.string().optional() }).strict() }).nullable();
const accountResultSchema = z.object({ version: z.number(), path: z.string() });

export { onboardingDraftDtoSchema, accountResultSchema };
