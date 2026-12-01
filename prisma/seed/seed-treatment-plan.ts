import type { Prisma } from "../../shared/generated/prisma/client";
import { seedClinicId, seedId } from "./seed-data";
const seedTreatmentPlan = async (tx: Prisma.TransactionClient) => {
  const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: seedClinicId } });
  if (!clinic.isDemoTemplate) throw new Error("Treatment plan seed requires the synthetic template.");
  const scope = { patientId: seedId("patient-andrea"), clinicId: seedClinicId };
  const steps = [
    { title: "Composite filling — synthetic plan", appointmentId: seedId("appointment-past-filling") },
    { title: "Cleaning and examination — synthetic plan", appointmentId: seedId("appointment-past-cleaning") },
    { title: "Next cleaning — synthetic plan", appointmentId: seedId("appointment-upcoming-cleaning") },
    { title: "Follow-up review — synthetic plan", appointmentId: null },
  ];
  for (const [position, step] of steps.entries()) await tx.treatmentPlanItem.upsert({ where: { patientId_position: { patientId: scope.patientId, position } }, create: { id: seedId(`plan-${position}`), ...scope, ...step, position, isSynthetic: true }, update: {} });
};
export { seedTreatmentPlan };
