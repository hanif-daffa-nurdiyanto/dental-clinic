import { z } from "zod";
import { calendarDateSchema } from "@/modules/booking/contracts";

const rescheduleAppointmentSchema = z.object({ idempotencyKey: z.string().uuid(), expectedVersion: z.number().int().positive(), startsAt: z.string().datetime(), dentistId: z.string().min(1).max(128).nullable() }).strict();
const rescheduleAvailabilitySchema = z.object({ date: calendarDateSchema, dentistId: z.string().min(1).max(128).optional() }).strict();
type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>;

export { rescheduleAppointmentSchema, rescheduleAvailabilitySchema };
export type { RescheduleAppointmentInput };
