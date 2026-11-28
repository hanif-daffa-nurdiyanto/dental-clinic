import { createHash } from "node:crypto";
import type { Prisma } from "../../shared/generated/prisma/client";
import { healthAnswersSchema } from "../../modules/onboarding/contracts";
import { completeHealth, partialHealth, seedAgreement, seedClinicId, seedId, seedPeople } from "./seed-data";
import { seedClinicMoment } from "./seed-date";

const seedOnboarding = async (transaction: Prisma.TransactionClient, anchor: Date) => {
  const agreementId = seedId("agreement-v1");
  await transaction.agreementVersion.upsert({ where: { id: agreementId }, create: { id: agreementId, clinicId: seedClinicId, version: "demo-v1", title: "Clinic agreement — synthetic demo", content: seedAgreement, contentHash: createHash("sha256").update(JSON.stringify(seedAgreement)).digest("hex"), publishedAt: seedClinicMoment(anchor, -220), isActive: true }, update: {} });
  for (const person of seedPeople) {
    const patientId = seedId(`patient-${person.key}`);
    const answers = person.key === "andrea" ? partialHealth : person.key === "jamie" ? completeHealth : healthAnswersSchema.parse({});
    await transaction.healthProfile.upsert({ where: { patientId }, create: { id: seedId(`health-${person.key}`), patientId, clinicId: seedClinicId, ...answers, submittedAt: person.status === "COMPLETED" ? seedClinicMoment(anchor, -1) : null }, update: {} });
    if (person.status === "COMPLETED") {
      await transaction.agreementAcceptance.upsert({ where: { id: seedId(`acceptance-${person.key}`) }, create: { id: seedId(`acceptance-${person.key}`), patientId, clinicId: seedClinicId, agreementVersionId: agreementId, idempotencyKey: seedId(`consent-${person.key}-v1`), signedName: `${person.firstName} ${person.lastName}`, agreedToTerms: true, examinationConsent: true, reminderConsent: true, acceptedAt: seedClinicMoment(anchor, person.key === "andrea" ? -200 : -7) }, update: {} });
      await transaction.emergencyContact.upsert({ where: { patientId }, create: { id: seedId(`contact-${person.key}`), patientId, clinicId: seedClinicId, name: person.key === "andrea" ? "Jose Reyes (demo)" : "Taylor Demo", relationship: "Spouse", phone: "+63 900 000 0000" }, update: {} });
    } else {
      await transaction.onboardingDraft.upsert({ where: { userId: seedId(`user-${person.key}`) }, create: { id: seedId(`draft-${person.key}`), userId: seedId(`user-${person.key}`), clinicId: seedClinicId, stage: "AGREEMENT", accountData: { firstName: person.firstName, lastName: person.lastName, email: person.email, mobile: person.mobile }, agreementData: { agreementVersionId: agreementId, agreement: false, examination: false, reminders: false, signature: `${person.firstName} ${person.lastName}` }, healthData: answers as Prisma.InputJsonValue }, update: {} });
    }
  }
};

export { seedOnboarding };
