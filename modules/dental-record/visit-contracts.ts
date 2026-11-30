import { z } from "zod";
import { fileSchema, prescriptionSchema, toothNumberSchema } from "./contracts";

const receiptSchema = z.object({ id: z.string(), number: z.string(), amountMinor: z.number().int(), currency: z.string(), issuedAt: z.string().datetime(), isSynthetic: z.boolean() });
const visitSummarySchema = z.object({
  id: z.string(), appointmentId: z.string(), reference: z.string(), title: z.string(), description: z.string(), dentistNote: z.string(), authorName: z.string(), clinicName: z.string(), occurredAt: z.string().datetime(), startsAt: z.string().datetime(), endsAt: z.string().datetime(), timezone: z.string(), version: z.number().int(), source: z.string(), consent: z.object({ source: z.string(), version: z.string() }), isSynthetic: z.boolean(),
  aftercare: z.array(z.object({ title: z.string(), description: z.string() }).strict()),
  treatments: z.array(z.object({ id: z.string(), title: z.string(), description: z.string(), toothNumber: toothNumberSchema.nullable(), quantity: z.number().int(), unitPriceMinor: z.number().int(), amountMinor: z.number().int() })),
  files: z.array(fileSchema), prescriptions: z.array(prescriptionSchema),
  payments: z.array(z.object({ id: z.string(), status: z.enum(["PENDING", "SETTLED", "VOIDED"]), amountMinor: z.number().int(), currency: z.string(), method: z.string(), settledAt: z.string().datetime().nullable(), isSynthetic: z.boolean(), receipt: receiptSchema.nullable() })),
  billing: z.object({ totalMinor: z.number().int(), paidMinor: z.number().int(), balanceMinor: z.number().int(), currency: z.string(), status: z.enum(["UNPAID", "PARTIALLY_PAID", "PAID", "NO_CHARGE"]) }),
  nextAppointment: z.object({ id: z.string(), serviceName: z.string(), startsAt: z.string().datetime() }).nullable(),
});
type VisitSummaryData = z.infer<typeof visitSummarySchema>;

export { visitSummarySchema };
export type { VisitSummaryData };
