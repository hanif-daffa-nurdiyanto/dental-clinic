import "server-only";
import { createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import type { Prisma } from "@/shared/generated/prisma/client";
import { requirePatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { agreementDataSchema, agreementFormSchema, agreementInputSchema, agreementSectionsSchema } from "../agreement-contracts";
import { DraftConflictError } from "./draft-service";

class AgreementError extends Error {
  constructor(readonly code: string, readonly status: 409 | 503, message: string) { super(message); }
}
const activeDocument = async (tx: Prisma.TransactionClient, clinicId: string) => {
  const document = await tx.agreementVersion.findFirst({ where: { clinicId, isActive: true, publishedAt: { lte: new Date() } } });
  if (!document) throw new AgreementError("AGREEMENT_UNAVAILABLE", 503, "The clinic agreement is unavailable. Please try again later.");
  return document;
};
const getAgreement = async (headers: Headers) => {
  const scope = await requirePatient(headers);
  return database.$transaction(async (tx) => {
    const document = await activeDocument(tx, scope.clinicId);
    const draft = await tx.onboardingDraft.findUnique({ where: { userId: scope.userId } });
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
    const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } });
    const acceptance = await tx.agreementAcceptance.findFirst({ where: { patientId: scope.patientId, agreementVersionId: document.id, withdrawnAt: null } });
    if (!draft || draft.clinicId !== scope.clinicId) throw new DraftConflictError();
    const stored = draft.agreementData as Record<string, unknown>;
    const savedForm = agreementFormSchema.safeParse({ agreement: stored.agreement, examination: stored.examination, reminders: stored.reminders, signature: stored.signature });
    const form = acceptance
      ? { agreement: acceptance.agreedToTerms, examination: acceptance.examinationConsent, reminders: acceptance.reminderConsent, signature: acceptance.signedName }
      : stored.agreementVersionId === document.id && savedForm.success ? savedForm.data : { agreement: false, examination: false, reminders: false, signature: `${patient.firstName} ${patient.lastName}` };
    return agreementDataSchema.parse({ document: { id: document.id, version: document.version, title: document.title, contentHash: document.contentHash, sections: agreementSectionsSchema.parse(document.content) }, clinic: { name: clinic.name, timezone: clinic.timezone }, today: new Intl.DateTimeFormat("en-CA", { timeZone: clinic.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()), form, draftVersion: draft.version, acceptance: acceptance && { acceptedAt: acceptance.acceptedAt.toISOString(), signedName: acceptance.signedName } });
  });
};
const saveAgreement = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(agreementInputSchema, input);
  const scope = await requirePatient(headers);
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    const document = await activeDocument(tx, scope.clinicId);
    if (document.id !== parsed.agreementVersionId) throw new AgreementError("AGREEMENT_CHANGED", 409, "The clinic agreement changed. Reload it before continuing.");
    const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM agreement_version WHERE id = ${document.id} AND "isActive" AND "publishedAt" <= CURRENT_TIMESTAMP FOR SHARE`;
    if (locked.length !== 1) throw new AgreementError("AGREEMENT_CHANGED", 409, "The clinic agreement changed. Reload it before continuing.");
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
    if (!patient.isActive) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    if (patient.onboardingStatus === "COMPLETED") throw new AgreementError("ONBOARDING_COMPLETED", 409, "Your onboarding is already complete.");
    const draft = await tx.onboardingDraft.findUnique({ where: { userId: scope.userId } });
    if (!draft || draft.clinicId !== scope.clinicId) throw new DraftConflictError();
    const acceptance = await tx.agreementAcceptance.findFirst({ where: { patientId: patient.id, agreementVersionId: document.id, withdrawnAt: null } });
    if (acceptance) {
      if (parsed.action !== "accept" || acceptance.signedName !== parsed.signature || acceptance.reminderConsent !== parsed.reminders) throw new AgreementError("AGREEMENT_ALREADY_ACCEPTED", 409, "This agreement was already signed. The signed record cannot be changed here.");
      return { version: draft.version, acceptedAt: acceptance.acceptedAt.toISOString() };
    }
    if (draft.version !== parsed.expectedVersion) throw new DraftConflictError();
    const { action, expectedVersion, agreementVersionId, ...form } = parsed;
    void expectedVersion;
    const acceptedAt = action === "accept" ? new Date() : null;
    if (acceptedAt) {
      await tx.agreementAcceptance.create({ data: { clinicId: scope.clinicId, patientId: patient.id, agreementVersionId, idempotencyKey: createHash("sha256").update(`${patient.id}:${agreementVersionId}:${draft.version}`).digest("hex"), signedName: form.signature, agreedToTerms: form.agreement, examinationConsent: form.examination, reminderConsent: form.reminders, acceptedAt } });
      await tx.patient.update({ where: { id: patient.id }, data: { onboardingStatus: "AGREEMENT_ACCEPTED" } });
    }
    const saved = await tx.onboardingDraft.update({ where: { id: draft.id, version: draft.version }, data: { agreementData: { agreementVersionId, ...form }, stage: acceptedAt ? "HEALTH" : "AGREEMENT", version: { increment: 1 } } });
    return { version: saved.version, acceptedAt: acceptedAt?.toISOString() ?? null };
  });
};
const requireAcceptedAgreement = async (headers: Headers) => {
  const scope = await requirePatient(headers);
  const document = await activeDocument(database, scope.clinicId);
  const acceptance = await database.agreementAcceptance.findFirst({ where: { patientId: scope.patientId, clinicId: scope.clinicId, agreementVersionId: document.id, withdrawnAt: null } });
  if (!acceptance || !["AGREEMENT_ACCEPTED", "COMPLETED"].includes(scope.onboardingStatus)) throw new AuthorizationError(403, "AGREEMENT_REQUIRED");
  return scope;
};

export { getAgreement, saveAgreement, requireAcceptedAgreement, AgreementError };
