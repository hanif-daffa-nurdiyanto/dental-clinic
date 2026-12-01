import { demoAssetSchema } from "@/modules/demo-assets/contracts";
import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  });
const availabilityInputSchema = z
  .object({
    serviceId: z.string().min(1).max(128),
    date: calendarDateSchema,
    dentistId: z.string().min(1).max(128).optional(),
  })
  .strict();
const catalogSchema = z.object({
  clinicId: z.string(),
  clinicName: z.string(),
  cancellationNoticeMinutes: z.number().int().nonnegative(),
  timezone: z.string(),
  reminders: z.object({ email: z.boolean(), sms: z.boolean() }),
  today: calendarDateSchema,
  maxDate: calendarDateSchema,
  services: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      name: z.string(),
      durationMinutes: z.number().int(),
      priceType: z.enum(["FIXED", "FROM", "FREE", "QUOTE"]),
      priceMinor: z.number().int().nullable(),
      currency: z.string(),
      iconKey: z.string().nullable(),
    }),
  ),
  dentists: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      serviceIds: z.array(z.string()),
      asset: demoAssetSchema.nullable().optional(),
    }),
  ),
});
const availabilitySchema = z.object({
  date: calendarDateSchema,
  timezone: z.string(),
  slots: z.array(
    z.object({
      time: z.string(),
      startsAt: z.string().datetime(),
      endsAt: z.string().datetime(),
      dentistIds: z.array(z.string()),
    }),
  ),
});

export {
  calendarDateSchema,
  availabilityInputSchema,
  catalogSchema,
  availabilitySchema,
};
