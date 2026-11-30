import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { Appointment, Clinic, Patient, Dentist } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { createBookingSchema, bookingReceiptSchema } from "../create-contracts";
import { clinicDate, addDays } from "./clinic-time";
import { readAvailability } from "./catalog-service";

class BookingError extends Error {
  constructor(readonly code: string, readonly status: 409, message: string) { super(message); }
}
const receipt = (record: Appointment, clinic: Clinic, patient: Patient, dentist: Dentist) => bookingReceiptSchema.parse({ id: record.id, reference: record.reference, status: record.status, serviceName: record.serviceName, startsAt: record.startsAt.toISOString(), endsAt: record.endsAt.toISOString(), durationMinutes: record.durationMinutes, priceType: record.priceType, estimatedCostMinor: record.estimatedCostMinor, currency: record.currency, dentistName: dentist.name, clinicName: clinic.name, timezone: clinic.timezone, patientFirstName: patient.firstName, notes: record.notes, emailReminder: record.emailReminder, smsReminder: record.smsReminder, cancellationDeadline: new Date(record.startsAt.getTime() - clinic.cancellationNoticeMinutes * 60_000).toISOString() });
const createBooking = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(createBookingSchema, input);
  const scope = await requirePortalPatient(headers);
  const requestHash = createHash("sha256").update(JSON.stringify({ ...parsed, startsAt: new Date(parsed.startsAt).toISOString() })).digest("hex");
  try {
    return await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
      // Booking mutations in a clinic share this lock. The DB exclusion remains
      // the final protection against writes outside this service.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`booking:${scope.clinicId}`}, 0))`;
      await tx.$queryRaw`SELECT id FROM clinic WHERE id = ${scope.clinicId} FOR SHARE`;
      await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR SHARE`;
      const clinic = await tx.clinic.findUnique({ where: { id: scope.clinicId } });
      const patient = await tx.patient.findUnique({ where: { id: scope.patientId } });
      if (!clinic?.isActive || clinic.isDemoTemplate || !patient?.isActive || patient.userId !== scope.userId || patient.onboardingStatus !== "COMPLETED") throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
      const existing = await tx.appointment.findUnique({ where: { patientId_idempotencyKey: { patientId: patient.id, idempotencyKey: parsed.idempotencyKey } } });
      if (existing) {
        if (existing.requestHash !== requestHash) throw new BookingError("IDEMPOTENCY_CONFLICT", 409, "This request was already used for different booking details.");
        return receipt(existing, clinic, patient, await tx.dentist.findUniqueOrThrow({ where: { id: existing.dentistId } }));
      }
      const startsAt = new Date(parsed.startsAt);
      const now = new Date();
      const date = clinicDate(startsAt, clinic.timezone);
      const today = clinicDate(now, clinic.timezone);
      if (startsAt <= now || date < today || date > addDays(today, 120)) throw new BookingError("SLOT_UNAVAILABLE", 409, "Choose a future time within the booking range.");
      await tx.$queryRaw`SELECT id FROM service WHERE id = ${parsed.serviceId} AND "clinicId" = ${clinic.id} FOR SHARE`;
      const service = await tx.service.findFirst({ where: { id: parsed.serviceId, clinicId: clinic.id, isActive: true } });
      if (!service) throw new AuthorizationError(403, "SERVICE_UNAVAILABLE");
      if (service.durationMinutes !== parsed.quote.durationMinutes || service.priceType !== parsed.quote.priceType || service.priceMinor !== parsed.quote.priceMinor || service.currency !== parsed.quote.currency) throw new BookingError("SERVICE_CHANGED", 409, "The service price or duration changed. Reload the service details before confirming.");
      const slots = await readAvailability(tx, clinic.id, clinic.timezone, service, date, parsed.dentistId ?? undefined, now);
      const slot = slots.find((row) => row.startsAt === startsAt.toISOString());
      if (!slot || slot.dentistIds.length === 0) throw new BookingError("SLOT_UNAVAILABLE", 409, "That time is no longer available. Choose another time or dentist.");
      const dentistId = slot.dentistIds[0];
      await tx.$queryRaw`SELECT id FROM dentist WHERE id = ${dentistId} FOR SHARE`;
      const dentist = await tx.dentist.findUniqueOrThrow({ where: { id: dentistId } });
      if (!dentist.isActive || dentist.clinicId !== clinic.id) throw new AuthorizationError(403, "DENTIST_UNAVAILABLE");
      const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
      const record = await tx.appointment.create({ data: {
        clinicId: clinic.id, patientId: patient.id, dentistId, serviceId: service.id, reference: `TT-${randomUUID().toUpperCase()}`, idempotencyKey: parsed.idempotencyKey, requestHash,
        anyAvailableDentist: parsed.dentistId === null, startsAt, endsAt,
        blockedStartsAt: new Date(startsAt.getTime() - service.bufferBeforeMinutes * 60_000), blockedEndsAt: new Date(endsAt.getTime() + service.bufferAfterMinutes * 60_000),
        durationMinutes: service.durationMinutes, bufferBeforeMinutes: service.bufferBeforeMinutes, bufferAfterMinutes: service.bufferAfterMinutes,
        serviceName: service.name, priceType: service.priceType, estimatedCostMinor: service.priceMinor, currency: service.currency,
        notes: parsed.notes || null, emailReminder: parsed.emailReminder, smsReminder: parsed.smsReminder,
        events: { create: { version: 1, type: "CREATED", toStatus: "CONFIRMED", actorUserId: scope.userId, nextData: { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), dentistId, serviceId: service.id, priceMinor: service.priceMinor, currency: service.currency } } },
      } });
      return receipt(record, clinic, patient, dentist);
    }, { maxWait: 5_000, timeout: 15_000 });
  } catch (error) {
    let diagnostic = "";
    try { diagnostic = JSON.stringify(error); } catch { /* Never log database payloads. */ }
    if (["23P01", "40001", "40P01", "P2034", "P2002"].some((code) => diagnostic.includes(code))) throw new BookingError("BOOKING_CONFLICT", 409, "The booking changed while you confirmed. Retry this request or choose another time.");
    throw error;
  }
};

export { createBooking, BookingError };
