import "server-only";
import { Prisma } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { requireSession, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { saveDraftSchema } from "../contracts";
import { requireClinicAccess } from "@/shared/server/clinic-access";

class DraftConflictError extends Error {
  readonly status = 409;
  readonly code = "DRAFT_CONFLICT";
  constructor() { super("The onboarding draft changed. Reload it before saving."); this.name = "DraftConflictError"; }
}

const loadOnboardingDraft = async (requestHeaders: Headers) => {
  const session = await requireSession(requestHeaders);
  const draft = await database.onboardingDraft.findUnique({ where: { userId: session.user.id }, include: { clinic: { select: { isActive: true } } } });
  if (!draft) return null;
  await requireClinicAccess({ userId: session.user.id, sessionId: session.session.id }, draft.clinicId);
  const patient = await database.patient.findUnique({ where: { userId: session.user.id }, select: { clinicId: true, isActive: true } });
  if (!draft.clinic.isActive || (patient && (!patient.isActive || patient.clinicId !== draft.clinicId))) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
  const { clinic, ...snapshot } = draft;
  void clinic;
  return snapshot;
};
const saveOnboardingDraft = async (input: unknown, requestHeaders: Headers) => {
  const session = await requireSession(requestHeaders);
  const parsed = parseInput(saveDraftSchema, input);
  await requireClinicAccess({ userId: session.user.id, sessionId: session.session.id }, parsed.clinicId);
  try {
    return await database.$transaction(async (transaction) => {
      const clinic = await transaction.clinic.findUnique({ where: { id: parsed.clinicId }, select: { isActive: true } });
      if (!clinic?.isActive) throw new AuthorizationError(403, "CLINIC_UNAVAILABLE");
      const patient = await transaction.patient.findUnique({ where: { userId: session.user.id }, select: { clinicId: true, isActive: true, onboardingStatus: true } });
      if (patient && (!patient.isActive || patient.clinicId !== parsed.clinicId)) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
      if (patient?.onboardingStatus === "COMPLETED") throw new DraftConflictError();
      const current = await transaction.onboardingDraft.findUnique({ where: { userId: session.user.id } });
      if ((current?.version ?? null) !== parsed.expectedVersion || (current && current.clinicId !== parsed.clinicId)) throw new DraftConflictError();
      const data = { stage: parsed.stage, accountData: parsed.accountData as Prisma.InputJsonValue, agreementData: parsed.agreementData as Prisma.InputJsonValue, healthData: parsed.healthData as Prisma.InputJsonValue };
      if (!current) return transaction.onboardingDraft.create({ data: { ...data, userId: session.user.id, clinicId: parsed.clinicId } });
      return transaction.onboardingDraft.update({ where: { id: current.id, version: current.version }, data: { ...data, version: { increment: 1 } } });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2025"].includes(error.code)) throw new DraftConflictError();
    throw error;
  }
};

export { saveOnboardingDraft, loadOnboardingDraft, DraftConflictError };
