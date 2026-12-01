import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";

// Explicit selects exclude credentials, sessions, auth tokens, private keys and other actors' IDs.
const exportSnapshot = async (tx: Prisma.TransactionClient, scope: { patientId: string; clinicId: string; userId: string }) => {
  const where = { patientId: scope.patientId, clinicId: scope.clinicId }; const take = 1001;
  const profile = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId }, select: { patientNumber: true, firstName: true, lastName: true, dateOfBirth: true, mobile: true, sex: true, address: true, onboardingStatus: true, createdAt: true, remindEmail: true, remindSms: true, remindRecord: true, remindCheckup: true, remindNews: true } });
  const account = await tx.user.findUniqueOrThrow({ where: { id: scope.userId }, select: { name: true, email: true, emailVerified: true, createdAt: true } });
  const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId }, select: { name: true, timezone: true } });
  const health = await tx.healthProfile.findFirst({ where, select: { underDoctorCare: true, hadSurgery: true, surgeryDetails: true, takesMedication: true, medicationDetails: true, allergies: true, conditions: true, smokesOrVapes: true, alcoholFrequency: true, pregnantOrNursing: true, lastDentalVisit: true, bleedingGums: true, dentalAnxiety: true, skippedQuestions: true, submittedAt: true, version: true } });
  const emergencyContact = await tx.emergencyContact.findFirst({ where, select: { name: true, relationship: true, phone: true } });
  const appointments = await tx.appointment.findMany({ where, take, orderBy: { id: "asc" }, select: { id: true, reference: true, serviceName: true, startsAt: true, endsAt: true, status: true, durationMinutes: true, priceType: true, estimatedCostMinor: true, currency: true, notes: true, emailReminder: true, smsReminder: true, cancelledAt: true, cancellationReason: true, completedAt: true } });
  const visits = await tx.visitSummary.findMany({ where, take, orderBy: { id: "asc" }, select: { id: true, appointmentId: true, title: true, description: true, dentistNote: true, aftercare: true, occurredAt: true, currency: true, totalMinor: true, authorName: true, version: true, isSynthetic: true } });
  const teeth = await tx.toothRecord.findMany({ where, take, orderBy: { number: "asc" }, select: { id: true, number: true, status: true, note: true, updatedAt: true } });
  const treatments = await tx.clinicalTreatment.findMany({ where, take, orderBy: { id: "asc" }, select: { visitId: true, toothRecordId: true, title: true, description: true, quantity: true, unitPriceMinor: true, amountMinor: true } });
  const toothHistory = await tx.toothHistory.findMany({ where, take, orderBy: { id: "asc" }, select: { toothRecordId: true, visitId: true, status: true, description: true, recordedAt: true } });
  const prescriptions = await tx.prescription.findMany({ where, take, orderBy: { id: "asc" }, select: { visitId: true, label: true, instructions: true, issuedAt: true, isSynthetic: true } });
  const files = await tx.medicalFile.findMany({ where, take, orderBy: { id: "asc" }, select: { id: true, visitId: true, label: true, category: true, mimeType: true, byteSize: true, recordedAt: true, isSynthetic: true } });
  const payments = await tx.clinicalPayment.findMany({ where, take, orderBy: { id: "asc" }, select: { id: true, visitId: true, status: true, amountMinor: true, currency: true, method: true, settledAt: true, isSynthetic: true } });
  const receipts = await tx.clinicalReceipt.findMany({ where, take, orderBy: { id: "asc" }, select: { visitId: true, paymentId: true, number: true, amountMinor: true, currency: true, issuedAt: true, isSynthetic: true } });
  const agreements = await tx.agreementAcceptance.findMany({ where, take, orderBy: { id: "asc" }, select: { signedName: true, agreedToTerms: true, examinationConsent: true, reminderConsent: true, acceptedAt: true, withdrawnAt: true, withdrawalReason: true, agreementVersion: { select: { version: true, title: true, content: true, publishedAt: true } } } });
  const notifications = await tx.notification.findMany({ where, take, orderBy: { id: "asc" }, select: { kind: true, title: true, description: true, createdAt: true, readAt: true } });
  const treatmentPlan = await tx.treatmentPlanItem.findMany({ where, take, orderBy: { position: "asc" }, select: { title: true, position: true, appointmentId: true, isSynthetic: true } });
  const collections = { treatmentPlan, appointments, visits, teeth, treatments, toothHistory, prescriptions, files, payments, receipts, agreements, notifications };
  if (Object.values(collections).some((rows) => rows.length > 1000)) return null;
  return { schemaVersion: 1, generatedAt: new Date().toISOString(), scope: "Portal profile and clinical record JSON; binary files and account photo are downloaded separately. Auth secrets and internal operational logs are excluded.", account, profile, clinic, health, emergencyContact, ...collections };
};
export { exportSnapshot };
