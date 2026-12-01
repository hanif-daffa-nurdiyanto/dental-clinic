import "server-only";
import { publishAppointmentNotification } from "@/modules/notifications/server";
import { createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { cancelAppointmentSchema } from "../cancel-contracts";
import { appointmentDetailDto } from "./detail-mapper";

class CancellationError extends Error {
  constructor(readonly code: string, readonly status: 404 | 409, message: string) { super(message); }
}
const cancelAppointment = async (id: string, input: unknown, headers: Headers) => {
  const parsed = parseInput(cancelAppointmentSchema, input);
  const scope = await requirePortalPatient(headers);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) throw new CancellationError("APPOINTMENT_NOT_FOUND", 404, "Appointment not found.");
  const requestHash = createHash("sha256").update(JSON.stringify(parsed)).digest("hex");
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`booking:${scope.clinicId}`}, 0))`;
    await tx.$queryRaw`SELECT id FROM clinic WHERE id = ${scope.clinicId} FOR SHARE`;
    await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR SHARE`;
    const clinic = await tx.clinic.findUnique({ where: { id: scope.clinicId } });
    const patient = await tx.patient.findUnique({ where: { id: scope.patientId } });
    if (!clinic?.isActive || clinic.isDemoTemplate || !patient?.isActive || patient.userId !== scope.userId || patient.onboardingStatus !== "COMPLETED") throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM appointment WHERE id = ${id} AND "patientId" = ${patient.id} AND "clinicId" = ${clinic.id} FOR UPDATE`;
    if (locked.length === 0) throw new CancellationError("APPOINTMENT_NOT_FOUND", 404, "Appointment not found.");
    const row = await tx.appointment.findUniqueOrThrow({ where: { id } });
    const existing = await tx.appointmentEvent.findFirst({ where: { appointmentId: row.id, clinicId: clinic.id, type: "CANCELLED", nextData: { path: ["idempotencyKey"], equals: parsed.idempotencyKey } } });
    if (existing) {
      if ((existing.nextData as { requestHash?: string } | null)?.requestHash !== requestHash) throw new CancellationError("IDEMPOTENCY_CONFLICT", 409, "This cancellation request was already used for different details.");
    } else {
      if (row.status !== "CONFIRMED") throw new CancellationError("CANCELLATION_NOT_ALLOWED", 409, "Only a confirmed appointment can be cancelled.");
      if (row.version !== parsed.expectedVersion) throw new CancellationError("APPOINTMENT_CHANGED", 409, "This appointment changed. Review the latest details before cancelling.");
      const now = new Date();
      const cutoff = row.startsAt.getTime() - clinic.cancellationNoticeMinutes * 60_000;
      if (now.getTime() >= cutoff || now >= row.startsAt) throw new CancellationError("CANCELLATION_CUTOFF_PASSED", 409, "Online cancellation has closed for this visit. Please contact the clinic.");
      await tx.appointment.update({ where: { id: row.id, version: row.version }, data: {
        status: "CANCELLED", cancelledAt: now, cancellationReason: parsed.reason, version: { increment: 1 },
        events: { create: { version: row.version + 1, type: "CANCELLED", fromStatus: "CONFIRMED", toStatus: "CANCELLED", actorUserId: scope.userId, reason: parsed.reason,
          previousData: { status: row.status, version: row.version, startsAt: row.startsAt.toISOString(), endsAt: row.endsAt.toISOString() },
          nextData: { idempotencyKey: parsed.idempotencyKey, requestHash, status: "CANCELLED", cancelledAt: now.toISOString(), reason: parsed.reason }, createdAt: now } },
      } });
      await publishAppointmentNotification(tx, await tx.appointment.findUniqueOrThrow({ where: { id: row.id } }), "cancelled", clinic.timezone);
    }
    const updated = await tx.appointment.findUniqueOrThrow({ where: { id: row.id } });
    const dentist = await tx.dentist.findUniqueOrThrow({ where: { id: updated.dentistId } });
    const events = await tx.appointmentEvent.findMany({ where: { appointmentId: updated.id, clinicId: clinic.id }, orderBy: { version: "asc" } });
    return appointmentDetailDto(updated, clinic, patient, dentist, events);
  }, { maxWait: 5_000, timeout: 15_000 });
};

export { cancelAppointment, CancellationError };
