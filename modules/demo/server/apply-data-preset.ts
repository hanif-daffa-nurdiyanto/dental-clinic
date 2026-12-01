import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";
import { deleteClinicalRecords } from "@/modules/clinical/server";
type DataPreset = "complete" | "empty" | "partial";
const applyDataPreset = async (tx: Prisma.TransactionClient, scope: { patientId: string; clinicId: string }, preset: DataPreset) => {
  // Caller holds the demo owner lock and has just cloned an isolated synthetic clinic.
  if (preset === "complete") return;
  if (preset === "empty") {
    await tx.treatmentPlanItem.deleteMany({ where: scope }); await deleteClinicalRecords(tx, scope.clinicId);
    await tx.appointmentEvent.deleteMany({ where: { clinicId: scope.clinicId } }); await tx.appointment.deleteMany({ where: scope });
    return;
  }
  const kept = await tx.toothRecord.findMany({ where: { ...scope, number: { in: [11, 12, 16, 26, 36] } }, select: { id: true } });
  const removed = await tx.toothRecord.findMany({ where: { ...scope, id: { notIn: kept.map((row) => row.id) } }, select: { id: true } }); const ids = removed.map((row) => row.id);
  await tx.toothHistory.deleteMany({ where: { ...scope, toothRecordId: { in: ids } } });
  await tx.clinicalTreatment.updateMany({ where: { ...scope, toothRecordId: { in: ids } }, data: { toothRecordId: null } });
  await tx.toothRecord.deleteMany({ where: { ...scope, id: { in: ids } } });
};
export { applyDataPreset };
export type { DataPreset };
