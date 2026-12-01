import { z } from "zod";

const quoteSchema = z
  .object({
    durationMinutes: z.number().int().positive(),
    priceType: z.enum(["FIXED", "FROM", "FREE", "QUOTE"]),
    priceMinor: z.number().int().nonnegative().nullable(),
    currency: z.string().length(3),
  })
  .strict();
const createBookingSchema = z
  .object({
    idempotencyKey: z.string().uuid(),
    serviceId: z.string().min(1).max(128),
    dentistId: z.string().min(1).max(128).nullable(),
    startsAt: z.string().datetime(),
    quote: quoteSchema,
    notes: z.string().trim().max(2000).default(""),
    emailReminder: z.boolean().default(true),
    smsReminder: z.boolean().default(true),
  })
  .strict();
const bookingReceiptSchema = z.object({
  id: z.string(),
  reference: z.string(),
  status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"]),
  serviceName: z.string(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  durationMinutes: z.number().int(),
  priceType: quoteSchema.shape.priceType,
  estimatedCostMinor: z.number().nullable(),
  currency: z.string(),
  dentistName: z.string(),
  clinicName: z.string(),
  timezone: z.string(),
  patientFirstName: z.string(),
  notes: z.string().nullable(),
  emailReminder: z.boolean(),
  smsReminder: z.boolean(),
  cancellationDeadline: z.string().datetime(),
});
type CreateBooking = z.infer<typeof createBookingSchema>;
type BookingReceipt = z.infer<typeof bookingReceiptSchema>;

export { createBookingSchema, bookingReceiptSchema };
export type { CreateBooking, BookingReceipt };
