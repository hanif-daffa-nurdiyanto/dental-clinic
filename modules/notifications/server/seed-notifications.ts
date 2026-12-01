import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";
import { publishNotification } from "./publish-notification";

// Synthetic examples use destination resources, never fixture IDs from a different clinic.
const seedPatientNotifications = async (tx: Prisma.TransactionClient, scope: { patientId: string; clinicId: string }) => {
  const patient = await tx.patient.findFirstOrThrow({ where: { id: scope.patientId, clinicId: scope.clinicId }, include: { clinic: { include: { demoWorkspace: true } }, user: true } });
  if (!patient.clinic.isDemoTemplate && (!patient.user.isDemo || patient.clinic.demoWorkspace?.ownerUserId !== patient.userId)) throw new Error("Notification seed requires a synthetic workspace.");
  const appointment = await tx.appointment.findFirst({ where: { ...scope, status: "CONFIRMED" }, orderBy: { startsAt: "asc" } });
  if (appointment) await publishNotification(tx, { ...scope, sourceKey: `seed:appointment:${appointment.id}`, kind: "appointment", title: "Appointment confirmed", description: `Synthetic demo: ${appointment.serviceName}. Open your appointment for its current schedule.`, target: "appointment", targetId: appointment.id, createdAt: new Date(Math.min(appointment.createdAt.getTime(), Date.now())) });
  const visit = await tx.visitSummary.findFirst({ where: { ...scope, isSynthetic: true }, orderBy: { occurredAt: "desc" } });
  if (visit) await publishNotification(tx, { ...scope, sourceKey: `seed:visit:${visit.id}`, kind: "record", title: "Your dental record was updated", description: "A synthetic visit summary is available in your dental record.", target: "visit", targetId: visit.id, createdAt: visit.occurredAt });
  const receipt = await tx.clinicalReceipt.findFirst({ where: { ...scope, isSynthetic: true, payment: { status: "SETTLED" } }, orderBy: { issuedAt: "desc" } });
  if (receipt) await publishNotification(tx, { ...scope, sourceKey: `seed:receipt:${receipt.id}`, kind: "receipt", title: "Receipt ready", description: "Your synthetic receipt is available in the visit summary.", target: "visit", targetId: receipt.visitId, createdAt: receipt.issuedAt, readAt: receipt.issuedAt });
};
export { seedPatientNotifications };
