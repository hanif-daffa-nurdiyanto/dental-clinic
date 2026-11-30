import "server-only";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { catalogSchema, availabilityInputSchema, availabilitySchema } from "../contracts";
import { clinicDate, clinicInstant, addDays } from "./clinic-time";
import { calculateAvailability } from "./availability-engine";

const getBookingCatalog = async (headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const [clinic, services, dentists] = await Promise.all([
    database.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } }),
    database.service.findMany({ where: { clinicId: scope.clinicId, isActive: true }, orderBy: { slug: "asc" } }),
    database.dentist.findMany({ where: { clinicId: scope.clinicId, isActive: true }, orderBy: { id: "asc" }, include: { services: { where: { service: { isActive: true } }, select: { serviceId: true } } } }),
  ]);
  const today = clinicDate(new Date(), scope.timezone);
  return catalogSchema.parse({ clinicId: clinic.id, clinicName: clinic.name, timezone: scope.timezone, today, maxDate: addDays(today, 120), services, dentists: dentists.map((row) => ({ id: row.id, name: row.name, serviceIds: row.services.map((link) => link.serviceId) })) });
};
const getBookingAvailability = async (input: unknown, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const parsed = parseInput(availabilityInputSchema, input);
  const now = new Date();
  const today = clinicDate(now, scope.timezone);
  if (parsed.date < today || parsed.date > addDays(today, 120)) return availabilitySchema.parse({ date: parsed.date, timezone: scope.timezone, slots: [] });
  const service = await database.service.findFirst({ where: { id: parsed.serviceId, clinicId: scope.clinicId, isActive: true } });
  if (!service) throw new AuthorizationError(403, "SERVICE_UNAVAILABLE");
  const dentists = await database.dentist.findMany({ where: { clinicId: scope.clinicId, isActive: true, ...(parsed.dentistId && { id: parsed.dentistId }), services: { some: { serviceId: service.id, clinicId: scope.clinicId } } }, select: { id: true }, orderBy: { id: "asc" } });
  if (parsed.dentistId && dentists.length === 0) throw new AuthorizationError(403, "DENTIST_UNAVAILABLE");
  const start = clinicInstant(parsed.date, 0, scope.timezone);
  const end = clinicInstant(parsed.date, 1440, scope.timezone);
  if (!start || !end) return { date: parsed.date, timezone: scope.timezone, slots: [] };
  const ids = dentists.map((row) => row.id);
  const [rules, exceptions, appointments] = await Promise.all([
    database.availabilityRule.findMany({ where: { clinicId: scope.clinicId, dentistId: { in: ids }, isActive: true, dayOfWeek: new Date(`${parsed.date}T12:00:00Z`).getUTCDay() } }),
    database.scheduleException.findMany({ where: { clinicId: scope.clinicId, OR: [{ dentistId: null }, { dentistId: { in: ids } }], startsAt: { lt: end }, endsAt: { gt: start } } }),
    database.appointment.findMany({ where: { clinicId: scope.clinicId, dentistId: { in: ids }, status: { not: "CANCELLED" }, blockedStartsAt: { lt: end }, blockedEndsAt: { gt: start } }, select: { dentistId: true, blockedStartsAt: true, blockedEndsAt: true } }),
  ]);
  return availabilitySchema.parse({ date: parsed.date, timezone: scope.timezone, slots: calculateAvailability({ date: parsed.date, timezone: scope.timezone, now, duration: service.durationMinutes, before: service.bufferBeforeMinutes, after: service.bufferAfterMinutes, dentists, rules, exceptions, appointments }) });
};

export { getBookingCatalog, getBookingAvailability };
