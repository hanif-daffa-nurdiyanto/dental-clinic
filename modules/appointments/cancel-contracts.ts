import { z } from "zod";

const cancellationReasons = ["Schedule conflict", "Feeling unwell", "No longer needed", "Cost", "Other"] as const;
const cancelAppointmentSchema = z.object({ idempotencyKey: z.string().uuid(), expectedVersion: z.number().int().positive(), reason: z.enum(cancellationReasons).nullable().default(null) }).strict();
type CancellationReason = typeof cancellationReasons[number];
type CancelAppointmentInput = z.infer<typeof cancelAppointmentSchema>;

export { cancellationReasons, cancelAppointmentSchema };
export type { CancellationReason, CancelAppointmentInput };
