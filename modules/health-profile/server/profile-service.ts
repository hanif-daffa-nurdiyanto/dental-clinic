import "server-only";
import { createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { cleanHealthAnswers, healthFromRecord, getHealthProgress } from "@/modules/onboarding/health-contracts";
import { updateHealthProfileSchema, healthProfileDtoSchema } from "../contracts";

class HealthProfileConflict extends Error {
  readonly code = "HEALTH_PROFILE_CHANGED";
  constructor() { super("Your health profile changed or this request was already used. Reload the latest profile before saving again."); }
}
const updateHealthProfile = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(updateHealthProfileSchema, input);
  const scope = await requirePortalPatient(headers);
  const payload = parsed.kind === "answers" ? { ...parsed, answers: cleanHealthAnswers(parsed.answers) } : parsed;
  const requestHash = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await tx.$queryRaw`SELECT id FROM clinic WHERE id = ${scope.clinicId} FOR SHARE`;
    await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR SHARE`;
    const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } });
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
    if (!clinic.isActive || clinic.isDemoTemplate || !patient.isActive || patient.userId !== scope.userId || patient.onboardingStatus !== "COMPLETED") throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    await tx.$queryRaw`SELECT id FROM health_profile WHERE "patientId" = ${patient.id} AND "clinicId" = ${clinic.id} FOR UPDATE`;
    const profile = await tx.healthProfile.findUnique({ where: { patientId: patient.id } });
    if (!profile || profile.clinicId !== clinic.id) throw new AuthorizationError(403, "HEALTH_PROFILE_REQUIRED");
    const replay = await tx.healthProfileChange.findUnique({ where: { patientId_requestKey: { patientId: patient.id, requestKey: payload.requestKey } } });
    if (replay && replay.requestHash !== requestHash) throw new HealthProfileConflict();
    if (!replay) {
      if (profile.version !== payload.expectedVersion) throw new HealthProfileConflict();
      const previous = healthFromRecord(profile);
      const changedFields: string[] = [];
      if (payload.kind === "answers") {
        for (const key of Object.keys(previous) as (keyof typeof previous)[]) if (JSON.stringify(previous[key]) !== JSON.stringify(payload.answers[key])) changedFields.push(`answers.${key}`);
        await tx.healthProfile.update({ where: { id: profile.id, version: profile.version }, data: { ...payload.answers, version: { increment: 1 } } });
      } else {
        const contact = await tx.emergencyContact.findUnique({ where: { patientId: patient.id }, select: { name: true, relationship: true, phone: true } });
        if (JSON.stringify(contact) !== JSON.stringify(payload.contact)) changedFields.push("contact");
        if (payload.contact) await tx.emergencyContact.upsert({ where: { patientId: patient.id }, create: { ...payload.contact, patientId: patient.id, clinicId: clinic.id }, update: payload.contact });
        else await tx.emergencyContact.deleteMany({ where: { patientId: patient.id, clinicId: clinic.id } });
        await tx.healthProfile.update({ where: { id: profile.id, version: profile.version }, data: { version: { increment: 1 } } });
      }
      await tx.healthProfileChange.create({ data: { patientId: patient.id, clinicId: clinic.id, actorUserId: scope.userId, version: profile.version + 1, requestKey: payload.requestKey, requestHash, changedFields } });
    }
    const saved = await tx.healthProfile.findUniqueOrThrow({ where: { patientId: patient.id } });
    const contact = await tx.emergencyContact.findUnique({ where: { patientId: patient.id }, select: { name: true, relationship: true, phone: true } });
    const answers = healthFromRecord(saved);
    return healthProfileDtoSchema.parse({ answers, progress: getHealthProgress(answers), version: saved.version, submittedAt: saved.submittedAt?.toISOString() ?? null, updatedAt: saved.updatedAt.toISOString(), contact });
  }, { maxWait: 5_000, timeout: 15_000 });
};

export { updateHealthProfile, HealthProfileConflict };
