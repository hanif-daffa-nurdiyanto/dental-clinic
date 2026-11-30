import "server-only";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { healthAnswersSchema, getHealthProgress } from "../contracts";
import { healthInputSchema, healthDataSchema, healthProfileDtoSchema, cleanHealthAnswers, healthFromRecord } from "../health-contracts";
import { requireAcceptedAgreement } from "./agreement-service";
import { DraftConflictError } from "./draft-service";

const getHealthDraft = async (headers: Headers) => {
  const scope = await requireAcceptedAgreement(headers);
  const draft = await database.onboardingDraft.findUnique({ where: { userId: scope.userId } });
  if (!draft || draft.clinicId !== scope.clinicId) throw new DraftConflictError();
  const answers = healthAnswersSchema.parse(draft.healthData);
  return healthDataSchema.parse({ answers, progress: getHealthProgress(answers), version: draft.version, submittedAt: null });
};
const saveHealthDraft = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(healthInputSchema, input);
  const scope = await requireAcceptedAgreement(headers);
  const answers = cleanHealthAnswers(parsed.answers);
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    const document = await tx.agreementVersion.findFirst({ where: { clinicId: scope.clinicId, isActive: true, publishedAt: { lte: new Date() } } });
    if (!document) throw new AuthorizationError(403, "AGREEMENT_REQUIRED");
    await tx.$queryRaw`SELECT id FROM agreement_version WHERE id = ${document.id} FOR SHARE`;
    const acceptance = await tx.agreementAcceptance.findFirst({ where: { patientId: scope.patientId, agreementVersionId: document.id, withdrawnAt: null } });
    if (!acceptance) throw new AuthorizationError(403, "AGREEMENT_REQUIRED");
    await tx.$queryRaw`SELECT id FROM agreement_acceptance WHERE id = ${acceptance.id} FOR SHARE`;
    const currentAcceptance = await tx.agreementAcceptance.findUniqueOrThrow({ where: { id: acceptance.id } });
    const currentDocument = await tx.agreementVersion.findUniqueOrThrow({ where: { id: document.id } });
    if (currentAcceptance.withdrawnAt || !currentDocument.isActive) throw new AuthorizationError(403, "AGREEMENT_REQUIRED");
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
    if (!patient.isActive) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    if (patient.onboardingStatus === "ACCOUNT_CREATED") throw new AuthorizationError(403, "AGREEMENT_REQUIRED");
    if (patient.onboardingStatus === "COMPLETED") {
      const profile = await tx.healthProfile.findUniqueOrThrow({ where: { patientId: patient.id } });
      if (parsed.action === "finish" && profile.submittedAt && JSON.stringify(healthFromRecord(profile)) === JSON.stringify(answers)) return { answers, progress: getHealthProgress(answers), version: (await tx.onboardingDraft.findUniqueOrThrow({ where: { userId: scope.userId } })).version, submittedAt: profile.submittedAt.toISOString() };
      throw new AuthorizationError(403, "ONBOARDING_COMPLETED");
    }
    const draft = await tx.onboardingDraft.findUnique({ where: { userId: scope.userId } });
    if (!draft || draft.clinicId !== scope.clinicId || draft.version !== parsed.expectedVersion) throw new DraftConflictError();
    const submittedAt = parsed.action === "finish" ? new Date() : null;
    if (submittedAt) {
      await tx.healthProfile.upsert({ where: { patientId: patient.id }, create: { ...answers, patientId: patient.id, clinicId: scope.clinicId, submittedAt }, update: { ...answers, submittedAt, version: { increment: 1 } } });
      await tx.patient.update({ where: { id: patient.id }, data: { onboardingStatus: "COMPLETED", remindEmail: acceptance.reminderConsent, remindSms: acceptance.reminderConsent } });
    }
    const saved = await tx.onboardingDraft.update({ where: { id: draft.id, version: draft.version }, data: { healthData: answers, stage: "HEALTH", version: { increment: 1 } } });
    return { answers, progress: getHealthProgress(answers), version: saved.version, submittedAt: submittedAt?.toISOString() ?? null };
  });
};
const getHealthProfile = async (headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  return database.$transaction(async (tx) => {
  const profile = await tx.healthProfile.findUnique({ where: { patientId: scope.patientId } });
  if (!profile || profile.clinicId !== scope.clinicId) throw new AuthorizationError(403, "HEALTH_PROFILE_REQUIRED");
  const contact = await tx.emergencyContact.findUnique({ where: { patientId: scope.patientId }, select: { name: true, relationship: true, phone: true } });
  const answers = healthFromRecord(profile);
  return healthProfileDtoSchema.parse({ answers, progress: getHealthProgress(answers), version: profile.version, submittedAt: profile.submittedAt?.toISOString() ?? null, updatedAt: profile.updatedAt.toISOString(), contact });
  }, { isolationLevel: "RepeatableRead" });
};

export { getHealthDraft, saveHealthDraft, getHealthProfile };
