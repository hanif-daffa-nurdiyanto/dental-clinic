import "server-only";
import { deleteClinicalRecords } from "@/modules/clinical/server";
import type { Prisma } from "@/shared/generated/prisma/client";

// Only pass a workspace loaded under the owner/expiry lock, never a request clinic ID.
const deleteWorkspaceData = async (tx: Prisma.TransactionClient, workspace: { id: string; clinicId: string; ownerUserId: string }) => {
  const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: workspace.clinicId } });
  const patients = await tx.patient.findMany({ where: { clinicId: clinic.id }, select: { userId: true } });
  if (clinic.isDemoTemplate || patients.some((row) => row.userId !== workspace.ownerUserId)) throw new Error("Refusing to delete non-workspace data.");
  const where = { clinicId: clinic.id };
  await tx.authEmail.deleteMany({ where: { userId: workspace.ownerUserId } });
  const avatar = await tx.accountAvatar.findFirst({ where });
  const files = await tx.medicalFile.findMany({ where: { ...where, storageKey: { not: null } }, select: { storageKey: true } });
  for (const storageKey of [...files.map((file) => file.storageKey!), ...(avatar ? [avatar.storageKey] : [])]) await tx.storageDeletion.upsert({ where: { storageKey }, create: { storageKey }, update: {} });
  await tx.accountAvatar.deleteMany({ where });
  await tx.user.updateMany({ where: { id: workspace.ownerUserId, image: { startsWith: "/api/account/avatar" } }, data: { image: null } });
  await tx.treatmentPlanItem.deleteMany({ where });
  await tx.privacyAudit.deleteMany({ where });
  await tx.privacyRequest.deleteMany({ where });
  await tx.notification.deleteMany({ where });
  await deleteClinicalRecords(tx, clinic.id);
  await tx.appointmentEvent.deleteMany({ where });
  await tx.appointment.deleteMany({ where });
  await tx.settingsChange.deleteMany({ where });
  await tx.demoEmailMessage.deleteMany({ where });
  await tx.documentDownload.deleteMany({ where });
  await tx.agreementAcceptance.deleteMany({ where });
  await tx.healthProfileChange.deleteMany({ where });
  await tx.healthProfile.deleteMany({ where });
  await tx.emergencyContact.deleteMany({ where });
  await tx.onboardingDraft.deleteMany({ where });
  await tx.patient.deleteMany({ where });
  await tx.agreementVersion.deleteMany({ where });
  await tx.scheduleException.deleteMany({ where });
  await tx.availabilityRule.deleteMany({ where });
  await tx.dentistService.deleteMany({ where });
  await tx.dentist.deleteMany({ where });
  await tx.service.deleteMany({ where });
  await tx.demoWorkspace.delete({ where: { id: workspace.id } });
  await tx.clinic.delete({ where: { id: clinic.id } });
};

export { deleteWorkspaceData };
