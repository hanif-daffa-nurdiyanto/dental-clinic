import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "@/shared/generated/prisma/client";
import { cloneClinicalRecords } from "@/modules/clinical/server";
import { demoTemplateClinicId } from "@/shared/config/demo";

const newId = () => randomUUID();
const withoutMetadata = <T extends { id: string; createdAt?: Date; updatedAt?: Date }>(row: T): Omit<T, "id" | "createdAt" | "updatedAt"> => {
  const { id, createdAt, updatedAt, ...data } = row;
  void id; void createdAt; void updatedAt;
  return data;
};
const localDate = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);

const cloneTemplate = async (tx: Prisma.TransactionClient, userId: string, now: Date, scenario: "PORTAL" | "REGISTRATION" = "PORTAL") => {
  const source = await tx.clinic.findUniqueOrThrow({ where: { id: demoTemplateClinicId } });
  if (!source.isDemoTemplate || !source.isActive || source.timezone !== "Asia/Manila") throw new Error("Demo template is unavailable.");
  const patient = await tx.patient.findUniqueOrThrow({ where: { clinicId_patientNumber: { clinicId: source.id, patientNumber: scenario === "REGISTRATION" ? "DEMO-ALEX" : "DEMO-ANDREA" } } });
  const clinicId = newId();
  const patientId = newId();
  // Move the frozen seed anchor to today's clinic-local calendar date.
  const delta = Date.parse(`${localDate(now)}T00:00:00Z`) - Date.parse(`${localDate(source.createdAt)}T00:00:00Z`);
  const shift = (value: Date) => new Date(value.getTime() + delta);
  const shiftNullable = (value: Date | null) => value && shift(value);
  const workingShift = (value: Date) => {
    const moved = shift(value);
    if (new Intl.DateTimeFormat("en", { timeZone: source.timezone, weekday: "short" }).format(moved) === "Sun") moved.setUTCDate(moved.getUTCDate() + 1);
    return moved;
  };
  await tx.clinic.create({ data: { id: clinicId, slug: `demo-${clinicId}`, name: source.name, timezone: source.timezone, cancellationNoticeMinutes: source.cancellationNoticeMinutes } });
  await tx.patient.create({ data: { ...withoutMetadata(patient), id: patientId, clinicId, userId, patientNumber: "DEMO-PATIENT" } });
  const dentists = await tx.dentist.findMany({ where: { clinicId: source.id } });
  const services = await tx.service.findMany({ where: { clinicId: source.id } });
  const dentistIds = new Map(dentists.map((row) => [row.id, newId()]));
  const serviceIds = new Map(services.map((row) => [row.id, newId()]));
  const mapped = (ids: Map<string, string>, id: string) => {
    const value = ids.get(id);
    if (!value) throw new Error("Incomplete demo template relation.");
    return value;
  };
  for (const row of dentists) await tx.dentist.create({ data: { ...withoutMetadata(row), id: mapped(dentistIds, row.id), clinicId } });
  for (const row of services) await tx.service.create({ data: { ...withoutMetadata(row), id: mapped(serviceIds, row.id), clinicId } });
  for (const row of await tx.dentistService.findMany({ where: { clinicId: source.id } })) {
    await tx.dentistService.create({ data: { clinicId, dentistId: mapped(dentistIds, row.dentistId), serviceId: mapped(serviceIds, row.serviceId) } });
  }
  for (const row of await tx.availabilityRule.findMany({ where: { clinicId: source.id } })) {
    await tx.availabilityRule.create({ data: { ...withoutMetadata(row), id: newId(), clinicId, dentistId: mapped(dentistIds, row.dentistId) } });
  }
  for (const row of await tx.scheduleException.findMany({ where: { clinicId: source.id } })) {
    const startsAt = workingShift(row.startsAt);
    await tx.scheduleException.create({ data: { ...withoutMetadata(row), id: newId(), clinicId, dentistId: row.dentistId && mapped(dentistIds, row.dentistId), startsAt, endsAt: new Date(startsAt.getTime() + row.endsAt.getTime() - row.startsAt.getTime()) } });
  }
  const agreementIds = new Map<string, string>();
  for (const row of await tx.agreementVersion.findMany({ where: { clinicId: source.id } })) {
    const id = newId(); agreementIds.set(row.id, id);
    await tx.agreementVersion.create({ data: { ...withoutMetadata(row), id, clinicId, content: row.content as Prisma.InputJsonValue, publishedAt: shiftNullable(row.publishedAt) } });
  }
  for (const row of await tx.agreementAcceptance.findMany({ where: { patientId: patient.id } })) {
    // The DB only accepts new signatures for an active published version.
    // M06 currently has one active version; fail atomically if the template changes.
    await tx.agreementAcceptance.create({ data: { ...withoutMetadata(row), id: newId(), clinicId, patientId, agreementVersionId: mapped(agreementIds, row.agreementVersionId), acceptedAt: shift(row.acceptedAt), withdrawnAt: shiftNullable(row.withdrawnAt) } });
  }
  const health = await tx.healthProfile.findUnique({ where: { patientId: patient.id } });
  if (health) await tx.healthProfile.create({ data: { ...withoutMetadata(health), id: newId(), clinicId, patientId, submittedAt: shiftNullable(health.submittedAt) } });
  const contact = await tx.emergencyContact.findUnique({ where: { patientId: patient.id } });
  if (contact) await tx.emergencyContact.create({ data: { ...withoutMetadata(contact), id: newId(), clinicId, patientId } });
  const draft = await tx.onboardingDraft.findUnique({ where: { userId: patient.userId } });
  if (draft) {
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const agreementData = draft.agreementData as Record<string, Prisma.InputJsonValue>;
    await tx.onboardingDraft.create({ data: { ...withoutMetadata(draft), id: newId(), userId, clinicId,
      accountData: { firstName: patient.firstName, lastName: patient.lastName, email: user.email, mobile: patient.mobile ?? "", dateOfBirth: patient.dateOfBirth?.toISOString().slice(0, 10) ?? "" },
      agreementData: { ...agreementData, agreementVersionId: mapped(agreementIds, String(agreementData.agreementVersionId)) }, healthData: draft.healthData as Prisma.InputJsonValue,
    } });
  }
  const appointmentIds = new Map<string, { id: string; delta: number }>();
  for (const row of await tx.appointment.findMany({ where: { patientId: patient.id }, include: { events: { orderBy: { version: "asc" } } } })) {
    const { events, ...booking } = row;
    const id = newId();
    const startsAt = workingShift(row.startsAt);
    const bookingDelta = startsAt.getTime() - row.startsAt.getTime();
    appointmentIds.set(row.id, { id, delta: bookingDelta });
    const bookingDate = (date: Date) => new Date(date.getTime() + bookingDelta);
    await tx.appointment.create({ data: {
      ...withoutMetadata(booking), id, clinicId, patientId,
      dentistId: mapped(dentistIds, row.dentistId), serviceId: mapped(serviceIds, row.serviceId), reference: `DEMO-${id}`,
      startsAt, endsAt: bookingDate(row.endsAt), blockedStartsAt: bookingDate(row.blockedStartsAt), blockedEndsAt: bookingDate(row.blockedEndsAt),
      cancelledAt: row.cancelledAt && bookingDate(row.cancelledAt), completedAt: row.completedAt && bookingDate(row.completedAt), noShowAt: row.noShowAt && bookingDate(row.noShowAt),
      createdAt: shift(row.createdAt),
      events: { create: events.map((event) => ({ id: newId(), actorUserId: userId, version: event.version, type: event.type, fromStatus: event.fromStatus, toStatus: event.toStatus, reason: event.reason, createdAt: bookingDate(event.createdAt) })) },
    } });
  }
  await cloneClinicalRecords(tx, { sourcePatientId: patient.id, patientId, clinicId, appointments: appointmentIds });
  for (const item of await tx.treatmentPlanItem.findMany({ where: { patientId: patient.id, clinicId: source.id } })) {
    if (!item.isSynthetic) throw new Error("Demo cannot clone a non-synthetic plan.");
    const appointmentId = item.appointmentId ? appointmentIds.get(item.appointmentId)?.id : null;
    if (item.appointmentId && !appointmentId) throw new Error("Missing synthetic plan appointment.");
    await tx.treatmentPlanItem.create({ data: { id: newId(), clinicId, patientId, title: item.title, position: item.position, appointmentId, isSynthetic: true } });
  }
  return { clinicId, patientId };
};

export { cloneTemplate };
