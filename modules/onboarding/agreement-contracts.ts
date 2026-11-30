import { z } from "zod";

const agreementFormSchema = z.object({ agreement: z.boolean(), examination: z.boolean(), reminders: z.boolean(), signature: z.string().trim().max(200) }).strict();
const agreementInputSchema = agreementFormSchema.extend({ agreementVersionId: z.string().min(1).max(128), expectedVersion: z.number().int().positive(), action: z.enum(["draft", "accept"]) }).strict().superRefine((input, context) => {
  if (input.action !== "accept") return;
  if (!input.agreement || !input.examination) context.addIssue({ code: "custom", path: ["agreement"], message: "Both required consents must be selected." });
  if (input.signature.length < 3) context.addIssue({ code: "custom", path: ["signature"], message: "Enter your full name." });
});
const agreementSectionsSchema = z.array(z.object({ title: z.string(), body: z.string() })).min(1);
const agreementDataSchema = z.object({
  document: z.object({ id: z.string(), version: z.string(), title: z.string(), contentHash: z.string(), sections: agreementSectionsSchema }),
  clinic: z.object({ name: z.string(), timezone: z.string() }), today: z.string(),
  form: agreementFormSchema, draftVersion: z.number().int(),
  acceptance: z.object({ acceptedAt: z.string().datetime(), signedName: z.string() }).nullable(),
});
const agreementResultSchema = z.object({ version: z.number().int(), acceptedAt: z.string().datetime().nullable() });
type AgreementForm = z.infer<typeof agreementFormSchema>;

export { agreementFormSchema, agreementInputSchema, agreementSectionsSchema, agreementDataSchema, agreementResultSchema };
export type { AgreementForm };
