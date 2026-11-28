import { z } from "zod";

const nameSchema = z.string().trim().min(1).max(100).transform((value) => value.replace(/\s+/g, " "));
const registrationPasswordSchema = z.string().min(8).max(128).regex(/[0-9]/).regex(/[^A-Za-z0-9\s]/);
const mobileSchema = z.string().trim().transform((value) => {
  const digits = value.replace(/[\s()-]/g, "");
  return /^09\d{9}$/.test(digits) ? `+63${digits.slice(1)}` : digits;
}).pipe(z.string().regex(/^\+[1-9]\d{7,14}$/));
const dateOfBirthSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= "1900-01-01" && value <= new Date().toISOString().slice(0, 10);
});
const accountProfileSchema = z.object({ firstName: nameSchema, lastName: nameSchema, dateOfBirth: dateOfBirthSchema, mobile: mobileSchema, email: z.string().trim().toLowerCase().pipe(z.string().email().max(254)) }).strict();
const accountSubmissionSchema = accountProfileSchema.extend({ password: registrationPasswordSchema.optional(), expectedVersion: z.number().int().positive().nullable() });
type AccountProfile = z.infer<typeof accountProfileSchema>;

export { accountProfileSchema, accountSubmissionSchema, registrationPasswordSchema };
export type { AccountProfile };
