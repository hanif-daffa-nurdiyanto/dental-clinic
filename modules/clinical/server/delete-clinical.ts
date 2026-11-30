import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";

// Called only after the caller validates and locks the private demo workspace.
const deleteClinicalRecords = async (tx: Prisma.TransactionClient, clinicId: string) => {
  const where = { clinicId };
  await tx.clinicalReceipt.deleteMany({ where });
  await tx.clinicalPayment.deleteMany({ where });
  await tx.medicalFile.deleteMany({ where });
  await tx.prescription.deleteMany({ where });
  await tx.toothHistory.deleteMany({ where });
  await tx.clinicalTreatment.deleteMany({ where });
  await tx.clinicalAudit.deleteMany({ where });
  await tx.visitSummary.deleteMany({ where });
  await tx.toothRecord.deleteMany({ where });
};

export { deleteClinicalRecords };
