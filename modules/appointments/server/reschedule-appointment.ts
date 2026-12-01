import "server-only";
import { publishAppointmentNotification } from "@/modules/notifications/server";
import { createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { rescheduleAppointmentSchema } from "../reschedule-contracts";
import { readAvailability } from "@/modules/booking/server/catalog-service";
import { clinicDate, addDays } from "@/modules/booking/server/clinic-time";
import { appointmentDetailDto } from "./detail-mapper";

class RescheduleError extends Error {
  constructor(readonly code: string, readonly status: 404 | 409, message: string) { super(message); }
}
const rescheduleAppointment = async (id: string, input: unknown, headers: Headers) => {
  const parsed = parseInput(rescheduleAppointmentSchema, input);
  const scope = await requirePortalPatient(headers);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new RescheduleError("APPOINTMENT_NOT_FOUND", 404, "Appointment not found.");
  const requestHash = createHash("sha256").update(JSON.stringify(parsed)).digest("hex");
  try { return await database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`booking:${scope.clinicId}`}, 0))`;
    await tx.$queryRaw`SELECT id FROM clinic WHERE id = ${scope.clinicId} FOR SHARE`;
    await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR SHARE`;
    const clinic = await tx.clinic.findUnique({ where: { id: scope.clinicId } });
    const patient = await tx.patient.findUnique({ where: { id: scope.patientId } });
    if (!clinic?.isActive || clinic.isDemoTemplate || !patient?.isActive || patient.userId !== scope.userId || patient.onboardingStatus !== "COMPLETED") throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM appointment WHERE id = ${id} AND "patientId" = ${patient.id} AND "clinicId" = ${clinic.id} FOR UPDATE`;
    if (locked.length === 0) throw new RescheduleError("APPOINTMENT_NOT_FOUND", 404, "Appointment not found.");
    const row = await tx.appointment.findUniqueOrThrow({ where: { id } });
    const existing = await tx.appointmentEvent.findFirst({ where: { appointmentId: row.id, clinicId: clinic.id, type: "RESCHEDULED", nextData: { path: ["idempotencyKey"], equals: parsed.idempotencyKey } } });
    if (existing) {
      if ((existing.nextData as { requestHash?: string } | null)?.requestHash !== requestHash) throw new RescheduleError("IDEMPOTENCY_CONFLICT", 409, "This reschedule request was already used for different details.");
    } else {
      if (row.status !== "CONFIRMED") throw new RescheduleError("RESCHEDULE_NOT_ALLOWED", 409, "Only a confirmed appointment can be rescheduled.");
      if (row.version !== parsed.expectedVersion) throw new RescheduleError("APPOINTMENT_CHANGED", 409, "This appointment changed. Review the latest details before rescheduling.");
      const now = new Date();
      const cutoff = row.startsAt.getTime() - clinic.cancellationNoticeMinutes * 60_000;
      if (now.getTime() >= cutoff || now >= row.startsAt) throw new RescheduleError("RESCHEDULE_CUTOFF_PASSED", 409, "Online reschedule has closed for this visit. Please contact the clinic.");
      const startsAt = new Date(parsed.startsAt);
      const date = clinicDate(startsAt, clinic.timezone);
      const today = clinicDate(now, clinic.timezone);
      if (startsAt <= now || date < today || date > addDays(today, 120)) throw new RescheduleError("SLOT_UNAVAILABLE", 409, "Choose a future time within the booking range.");
      await tx.$queryRaw`SELECT id FROM service WHERE id = ${row.serviceId} FOR SHARE`;
      const service = await tx.service.findFirst({ where: { id: row.serviceId, clinicId: clinic.id, isActive: true } });
      if (!service) throw new RescheduleError("SERVICE_UNAVAILABLE", 409, "This service is no longer available. Please contact the clinic.");
      const slots = await readAvailability(tx, clinic.id, clinic.timezone, { ...row, id: row.serviceId }, date, parsed.dentistId ?? undefined, now, row.id);
      const slot = slots.find((item) => item.startsAt === startsAt.toISOString());
      if (!slot || slot.dentistIds.length === 0) throw new RescheduleError("SLOT_UNAVAILABLE", 409, "That time is no longer available. Choose another time or dentist.");
      const dentistId = slot.dentistIds[0];
      if (startsAt.getTime() === row.startsAt.getTime() && dentistId === row.dentistId) throw new RescheduleError("SCHEDULE_UNCHANGED", 409, "Choose a different time or dentist.");
      await tx.$queryRaw`SELECT id FROM dentist WHERE id = ${dentistId} FOR SHARE`;
      const dentist = await tx.dentist.findUniqueOrThrow({ where: { id: dentistId } });
      if (!dentist.isActive || dentist.clinicId !== clinic.id) throw new RescheduleError("DENTIST_UNAVAILABLE", 409, "This dentist is no longer available.");
      const endsAt = new Date(startsAt.getTime() + row.durationMinutes * 60_000);
      await tx.appointment.update({ where: { id: row.id, version: row.version }, data: {
        startsAt, endsAt, dentistId, anyAvailableDentist: parsed.dentistId === null,
        blockedStartsAt: new Date(startsAt.getTime() - row.bufferBeforeMinutes * 60_000), blockedEndsAt: new Date(endsAt.getTime() + row.bufferAfterMinutes * 60_000), version: { increment: 1 },
        events: { create: { version: row.version + 1, type: "RESCHEDULED", fromStatus: "CONFIRMED", toStatus: "CONFIRMED", actorUserId: scope.userId,
          previousData: { startsAt: row.startsAt.toISOString(), endsAt: row.endsAt.toISOString(), dentistId: row.dentistId, version: row.version },
          nextData: { idempotencyKey: parsed.idempotencyKey, requestHash, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), dentistId }, createdAt: now } },
      } });
      await publishAppointmentNotification(tx, await tx.appointment.findUniqueOrThrow({ where: { id: row.id } }), "rescheduled", clinic.timezone);
    }
    const updated = await tx.appointment.findUniqueOrThrow({ where: { id: row.id } });
    const dentist = await tx.dentist.findUniqueOrThrow({ where: { id: updated.dentistId } });
    const events = await tx.appointmentEvent.findMany({ where: { appointmentId: updated.id, clinicId: clinic.id }, orderBy: { version: "asc" } });
    return appointmentDetailDto(updated, clinic, patient, dentist, events);
  }, { maxWait: 5_000, timeout: 15_000 });
  } catch (error) {
    let diagnostic = "";
    try { diagnostic = JSON.stringify(error); } catch { /* Do not log database payloads. */ }
    if (["23P01", "40001", "40P01", "P2034", "P2002"].some((code) => diagnostic.includes(code))) throw new RescheduleError("SCHEDULE_CONFLICT", 409, "The schedule changed while you confirmed. Review availability and try again.");
    throw error;
  }
};

export { rescheduleAppointment, RescheduleError };
