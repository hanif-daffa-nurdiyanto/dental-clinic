import { z } from "zod";
import { accountProfileSchema } from "@/modules/onboarding/account-contracts";

const personalSchema = accountProfileSchema.pick({ firstName: true, lastName: true, dateOfBirth: true, mobile: true }).extend({ sex: z.enum(["FEMALE", "MALE", "PREFER_NOT_TO_SAY"]).nullable(), address: z.string().trim().max(500).transform((value) => value || null).nullable() }).strict();
const remindersSchema = z.object({ email: z.boolean(), text: z.boolean(), record: z.boolean(), checkup: z.boolean(), news: z.boolean() }).strict();
const accountSettingsSchema = z.object({ personal: personalSchema.extend({ dateOfBirth: z.string().nullable(), mobile: z.string().nullable() }), profileVersion: z.number().int(), reminders: remindersSchema, reminderVersion: z.number().int(), email: z.string().email(), emailVerified: z.boolean(), timezone: z.string(), memberSince: z.string().datetime(), demoEmail: z.boolean(), emailChangeAvailable: z.boolean() });
const mutationFields = { expectedVersion: z.number().int().positive(), requestKey: z.string().uuid() };
const updateSettingsSchema = z.discriminatedUnion("kind", [z.object({ ...mutationFields, kind: z.literal("profile"), personal: personalSchema }).strict(), z.object({ ...mutationFields, kind: z.literal("reminders"), reminders: remindersSchema }).strict()]);
type AccountSettings = z.infer<typeof accountSettingsSchema>;
type SettingsInput = z.infer<typeof updateSettingsSchema>;

export { personalSchema, remindersSchema, accountSettingsSchema, updateSettingsSchema };
export type { AccountSettings, SettingsInput };
