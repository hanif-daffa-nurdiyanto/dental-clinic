import "server-only";
import { randomUUID } from "node:crypto";
import { database } from "@/shared/server/database/client";
import { requireSession, AuthorizationError } from "@/shared/server/session";
import { requireClinicAccess } from "@/shared/server/clinic-access";
import { serverEnv } from "@/shared/server/env";
import { parseInput, InputValidationError } from "@/shared/server/api-response";
import { accountSubmissionSchema } from "../account-contracts";
import { healthAnswersSchema } from "../contracts";
import { DraftConflictError } from "./draft-service";

class RegistrationError extends Error {
  constructor(readonly code: string, readonly status: 409 | 503, message: string) { super(message); }
}
const registrationClinic = async () => {
  const id = serverEnv.REGISTRATION_CLINIC_ID;
  const clinic = id && await database.clinic.findUnique({ where: { id }, include: { demoWorkspace: true } });
  if (!clinic || !clinic.isActive || clinic.isDemoTemplate || clinic.demoWorkspace) throw new RegistrationError("REGISTRATION_UNAVAILABLE", 503, "Registration is temporarily unavailable. Please contact the clinic.");
  return clinic.id;
};
const saveAccountProfile = async (input: unknown, requestHeaders: Headers) => {
  const { password, expectedVersion, ...profile } = parseInput(accountSubmissionSchema, input);
  void password;
  const session = await requireSession(requestHeaders);
  if (profile.email !== session.user.email.toLowerCase()) throw new InputValidationError({ email: ["Use the email address of your signed-in account."] });
  const existing = await database.patient.findUnique({ where: { userId: session.user.id } });
  const clinicId = existing?.clinicId ?? await registrationClinic();
  await requireClinicAccess({ userId: session.user.id, sessionId: session.session.id }, clinicId);
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${session.user.id}, 0))`;
    const patient = await tx.patient.findUnique({ where: { userId: session.user.id } });
    if (patient && (!patient.isActive || patient.clinicId !== clinicId)) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    if (patient?.onboardingStatus === "COMPLETED") throw new RegistrationError("ONBOARDING_COMPLETED", 409, "Your account is already set up. Open your portal to edit it.");
    const current = await tx.onboardingDraft.findUnique({ where: { userId: session.user.id } });
    if ((current?.version ?? null) !== expectedVersion || (current && current.clinicId !== clinicId)) throw new DraftConflictError();
    await tx.user.update({ where: { id: session.user.id }, data: { name: `${profile.firstName} ${profile.lastName}` } });
    const data = { firstName: profile.firstName, lastName: profile.lastName, mobile: profile.mobile, dateOfBirth: new Date(`${profile.dateOfBirth}T00:00:00Z`) };
    if (patient) await tx.patient.update({ where: { id: patient.id }, data });
    else await tx.patient.create({ data: { ...data, userId: session.user.id, clinicId, patientNumber: `PT-${randomUUID()}` } });
    const draft = current
      ? await tx.onboardingDraft.update({ where: { id: current.id, version: current.version }, data: { accountData: profile, stage: patient?.onboardingStatus === "AGREEMENT_ACCEPTED" ? "HEALTH" : "AGREEMENT", version: { increment: 1 } } })
      : await tx.onboardingDraft.create({ data: { userId: session.user.id, clinicId, accountData: profile, stage: "AGREEMENT", healthData: healthAnswersSchema.parse({}) } });
    return { version: draft.version, path: draft.stage === "HEALTH" ? "/health-check" : "/clinic-agreement" };
  });
};

export { registrationClinic, saveAccountProfile, RegistrationError };
