import { z } from "zod";
import { calendarDateSchema } from "@/modules/booking/contracts";
import { bookingReceiptSchema } from "@/modules/booking/create-contracts";

const appointmentFilterSchema = z.enum(["all", "upcoming", "completed", "cancelled"]);
const historyDateSchema = calendarDateSchema.refine((value) => value >= "1900-01-01" && value <= "9998-12-31");
const listInputSchema = z.object({ filter: appointmentFilterSchema.default("all"), date: historyDateSchema.optional(), page: z.coerce.number().int().min(1).max(10000).default(1), pageSize: z.coerce.number().int().min(1).max(50).default(10) }).strict();
const exportInputSchema = z.object({ filter: appointmentFilterSchema.default("all"), date: historyDateSchema.optional() }).strict();
const appointmentSummarySchema = bookingReceiptSchema.pick({ id: true, reference: true, status: true, serviceName: true, startsAt: true, endsAt: true, durationMinutes: true, dentistName: true, clinicName: true, timezone: true });
const appointmentDetailSchema = bookingReceiptSchema.extend({ asOf: z.string().datetime(), visitId: z.string().nullable(), serviceId: z.string(), dentistId: z.string(), version: z.number().int(), createdAt: z.string().datetime(), cancelledAt: z.string().datetime().nullable(), cancellationReason: z.string().nullable(), events: z.array(z.object({ version: z.number().int(), type: z.enum(["CREATED", "RESCHEDULED", "CANCELLED", "COMPLETED", "NO_SHOW"]), createdAt: z.string().datetime(), reason: z.string().nullable() })) });
const appointmentListSchema = z.object({ items: z.array(appointmentSummarySchema), page: z.number(), pageSize: z.number(), total: z.number(), pages: z.number(), asOf: z.string().datetime(), today: calendarDateSchema, counts: z.object({ all: z.number(), upcoming: z.number(), completed: z.number(), cancelled: z.number() }), next: appointmentSummarySchema.nullable() });
type AppointmentSummary = z.infer<typeof appointmentSummarySchema>;
type AppointmentDetail = z.infer<typeof appointmentDetailSchema>;

export { appointmentFilterSchema, listInputSchema, exportInputSchema, appointmentSummarySchema, appointmentDetailSchema, appointmentListSchema };
export type { AppointmentSummary, AppointmentDetail };
