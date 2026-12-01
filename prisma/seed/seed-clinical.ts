import type { Prisma } from "../../shared/generated/prisma/client";
import { seedClinicId, seedId } from "./seed-data";

const seedClinical = async (tx: Prisma.TransactionClient) => {
  const patientId = seedId("patient-andrea");
  const scope = { patientId, clinicId: seedClinicId };
  const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: seedClinicId } });
  if (!clinic.isDemoTemplate) throw new Error("Clinical seed requires the synthetic template clinic.");
  const source = "synthetic-clinical-seed:v1";
  for (const quadrant of [1, 2, 3, 4]) for (let position = 1; position <= 8; position++) {
    const number = quadrant * 10 + position;
    const status = [18, 28].includes(number) ? "MISSING" : [16, 26, 46].includes(number) ? "FILLING" : [36, 37].includes(number) ? "WATCH" : "HEALTHY";
    const row = await tx.toothRecord.upsert({ where: { patientId_number: { patientId, number } }, create: { id: seedId(`tooth-${number}`), ...scope, number, status, note: "Synthetic chart observation; not a real clinical record." }, update: {} });
    if (row.clinicId !== seedClinicId) throw new Error("Clinical seed tooth scope mismatch.");
  }
  for (const kind of ["filling", "cleaning"] as const) {
    const appointment = await tx.appointment.findUniqueOrThrow({ where: { id: seedId(`appointment-past-${kind}`) } });
    if (appointment.status !== "COMPLETED" || appointment.patientId !== patientId || appointment.clinicId !== seedClinicId) throw new Error("Clinical seed requires an owned completed appointment.");
    const dentist = await tx.dentist.findUniqueOrThrow({ where: { id: appointment.dentistId } });
    const visitId = seedId(`visit-${kind}`);
    const existing = await tx.visitSummary.findUnique({ where: { id: visitId } });
    if (existing) { if (existing.patientId !== patientId || existing.clinicId !== seedClinicId || existing.appointmentId !== appointment.id || !existing.isSynthetic) throw new Error("Clinical seed visit scope mismatch."); continue; }
    const filling = kind === "filling";
    const occurredAt = appointment.completedAt!;
    const totalMinor = filling ? 180000 : 200000;
    await tx.visitSummary.create({ data: { id: visitId, ...scope, appointmentId: appointment.id, title: filling ? "Composite filling, tooth 26 — synthetic demo" : "Cleaning and examination — synthetic demo", description: "Synthetic visit summary for demonstration only. No real patient treatment is represented.", dentistNote: "Synthetic clinician note: monitor teeth 36 and 37 at the next examination.", aftercare: [{ title: "Demo aftercare placeholder", description: "For demonstration only. Ask your treating clinician for actual aftercare instructions." }], occurredAt, currency: "PHP", totalMinor, isSynthetic: true, source, consentSource: "DEMO_FIXTURE — not evidence of patient consent", consentVersion: "synthetic-clinical-v1", authorName: dentist.name } });
    const lines = filling ? [{ key: "filling", title: "Composite filling (1 surface)", amount: 150000, tooth: 26 }, { key: "anesthetic", title: "Local anesthetic", amount: 30000, tooth: 26 }] : [{ key: "cleaning", title: "Cleaning and polish", amount: 120000, tooth: null }, { key: "examination", title: "Dental examination", amount: 80000, tooth: null }];
    for (const line of lines) await tx.clinicalTreatment.create({ data: { id: seedId(`treatment-${line.key}`), ...scope, visitId, toothRecordId: line.tooth ? seedId(`tooth-${line.tooth}`) : null, title: line.title, description: "Synthetic treatment item", quantity: 1, unitPriceMinor: line.amount, amountMinor: line.amount } });
    for (const tooth of filling ? [16, 26, 46] : [36, 37, 18, 28]) await tx.toothHistory.create({ data: { id: seedId(`history-${kind}-${tooth}`), ...scope, visitId, toothRecordId: seedId(`tooth-${tooth}`), status: [18, 28].includes(tooth) ? "MISSING" : [36, 37].includes(tooth) ? "WATCH" : "FILLING", description: tooth === 26 ? "Synthetic composite restoration recorded" : "Synthetic baseline observation; not a claim of treatment during this visit", recordedAt: occurredAt } });
    for (const view of filling ? ["before", "after"] : ["bitewing-left", "bitewing-right"]) await tx.medicalFile.create({ data: { id: seedId(`file-${view}`), ...scope, visitId, label: `Synthetic ${view} placeholder — not a patient image`, category: filling ? view.toUpperCase() : "XRAY", mimeType: "image/png", isSynthetic: true, source: "synthetic-demo-file:v1", recordedAt: occurredAt } });
    if (filling) await tx.prescription.create({ data: { id: seedId("prescription-example"), ...scope, visitId, label: "Synthetic prescription layout example — not valid for dispensing", instructions: "Demonstration only. No medication is prescribed by this sample.", issuedAt: occurredAt, isSynthetic: true, source } });
    const paymentId = seedId(`payment-${kind}`);
    await tx.clinicalPayment.create({ data: { id: paymentId, ...scope, visitId, status: filling ? "SETTLED" : "PENDING", amountMinor: totalMinor, currency: "PHP", method: "DEMO_CASH", settledAt: filling ? occurredAt : null, isSynthetic: true, source } });
    if (filling) await tx.clinicalReceipt.create({ data: { id: seedId("receipt-filling"), ...scope, visitId, paymentId, number: "SYNTHETIC-DEMO-FILLING-001", amountMinor: totalMinor, currency: "PHP", issuedAt: occurredAt, isSynthetic: true, source } });
    await tx.clinicalAudit.create({ data: { id: seedId(`clinical-audit-${kind}`), ...scope, visitId, version: 1, action: "SEEDED_SYNTHETIC_VISIT", actorSource: source, recordedAt: occurredAt } });
  }
};

export { seedClinical };
