import "server-only";
import { readDemoAssets } from "@/modules/demo-assets/server/read-assets";
import type { Prisma } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { catalogSchema, availabilityInputSchema, availabilitySchema } from "../contracts";
import { clinicDate, clinicInstant, addDays } from "./clinic-time";
import { calculateAvailability } from "./availability-engine";

const getBookingCatalog = async (headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const assets = scope.workspaceId ? await readDemoAssets() : null;
  const [clinic, services, dentists] = await Promise.all([
    database.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } }),
    database.service.findMany({ where: { clinicId: scope.clinicId, isActive: true }, orderBy: { slug: "asc" } }),
    database.dentist.findMany({ where: { clinicId: scope.clinicId, isActive: true }, orderBy: { id: "asc" }, include: { services: { where: { service: { isActive: true } }, select: { serviceId: true } } } }),
  ]);
  const patient = await database.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
  const today = clinicDate(new Date(), scope.timezone);
  return catalogSchema.parse({ clinicId: clinic.id, clinicName: clinic.name, cancellationNoticeMinutes: clinic.cancellationNoticeMinutes, timezone: scope.timezone, reminders: { email: patient.remindEmail, sms: patient.remindSms }, today, maxDate: addDays(today, 120), services, dentists: dentists.map((row) => ({ id: row.id, name: row.name, asset: assets?.[row.slug as "maria-santos" | "paolo-lim"] ?? null, serviceIds: row.services.map((link) => link.serviceId) })) });
};
const getBookingAvailability = async (input: unknown, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const parsed = parseInput(availabilityInputSchema, input);
  const now = new Date();
  const today = clinicDate(now, scope.timezone);
  if (parsed.date < today || parsed.date > addDays(today, 120)) return availabilitySchema.parse({ date: parsed.date, timezone: scope.timezone, slots: [] });
  const service = await database.service.findFirst({ where: { id: parsed.serviceId, clinicId: scope.clinicId, isActive: true } });
  if (!service) throw new AuthorizationError(403, "SERVICE_UNAVAILABLE");
  return availabilitySchema.parse({ date: parsed.date, timezone: scope.timezone, slots: await readAvailability(database, scope.clinicId, scope.timezone, service, parsed.date, parsed.dentistId, now) });
};

const readAvailability = async (tx: Prisma.TransactionClient, clinicId: string, timezone: string, service: { id: string; durationMinutes: number; bufferBeforeMinutes: number; bufferAfterMinutes: number }, date: string, dentistId: string | undefined, now: Date, excludeAppointmentId?: string) => {
  const dentists = await tx.dentist.findMany({ where: { clinicId: clinicId, isActive: true, ...(dentistId && { id: dentistId }), services: { some: { serviceId: service.id, clinicId: clinicId } } }, select: { id: true }, orderBy: { id: "asc" } });
  if (dentistId && dentists.length === 0) throw new AuthorizationError(403, "DENTIST_UNAVAILABLE");
  const start = clinicInstant(date, 0, timezone);
  const end = clinicInstant(date, 1440, timezone);
  if (!start || !end) return [];
  const ids = dentists.map((row) => row.id);
  const rules = await tx.availabilityRule.findMany({ where: { clinicId: clinicId, dentistId: { in: ids }, isActive: true, dayOfWeek: new Date(`${date}T12:00:00Z`).getUTCDay() } });
  const exceptions = await tx.scheduleException.findMany({ where: { clinicId: clinicId, OR: [{ dentistId: null }, { dentistId: { in: ids } }], startsAt: { lt: end }, endsAt: { gt: start } } });
  const appointments = await tx.appointment.findMany({ where: { clinicId: clinicId, dentistId: { in: ids }, status: { not: "CANCELLED" }, ...(excludeAppointmentId && { id: { not: excludeAppointmentId } }), blockedStartsAt: { lt: end }, blockedEndsAt: { gt: start } }, select: { dentistId: true, blockedStartsAt: true, blockedEndsAt: true } });
  return calculateAvailability({ date: date, timezone: timezone, now, duration: service.durationMinutes, before: service.bufferBeforeMinutes, after: service.bufferAfterMinutes, dentists, rules, exceptions, appointments });
};

export { getBookingCatalog, getBookingAvailability, readAvailability };
