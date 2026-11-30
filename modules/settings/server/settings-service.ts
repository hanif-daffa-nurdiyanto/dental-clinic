import "server-only";
import { createHash } from "node:crypto";
import type { Prisma } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";
import { parseInput } from "@/shared/server/api-response";
import { accountSettingsSchema, updateSettingsSchema } from "../contracts";

class SettingsConflict extends Error { readonly code = "SETTINGS_CHANGED"; constructor() { super("These settings changed. Reload saved settings before trying again."); } }
const readSettings = async (tx: Prisma.TransactionClient, patientId: string, clinicId: string) => {
  const patient = await tx.patient.findFirstOrThrow({ where: { id: patientId, clinicId } });
  const user = await tx.user.findUniqueOrThrow({ where: { id: patient.userId } });
  const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: clinicId } });
  return accountSettingsSchema.parse({ personal: { firstName: patient.firstName, lastName: patient.lastName, dateOfBirth: patient.dateOfBirth?.toISOString().slice(0,10) ?? null, mobile: patient.mobile, sex: patient.sex, address: patient.address }, profileVersion: patient.profileVersion, reminderVersion: patient.reminderVersion, reminders: { email: patient.remindEmail, text: patient.remindSms, record: patient.remindRecord, checkup: patient.remindCheckup, news: patient.remindNews }, email: user.email, emailVerified: user.emailVerified, timezone: clinic.timezone, memberSince: patient.createdAt.toISOString(), demoEmail: user.isDemo && serverEnv.MODE_DEMO, emailChangeAvailable: user.isDemo && serverEnv.MODE_DEMO });
};
const getSettings = async (headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  return database.$transaction((tx) => readSettings(tx, scope.patientId, scope.clinicId), { isolationLevel: "RepeatableRead" });
};
const updateSettings = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(updateSettingsSchema, input); const scope = await requirePortalPatient(headers);
  const hash = createHash("sha256").update(JSON.stringify(parsed)).digest("hex");
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR UPDATE`;
    const patient = await tx.patient.findFirst({ where: { id: scope.patientId, clinicId: scope.clinicId, userId: scope.userId, isActive: true, onboardingStatus: "COMPLETED", clinic: { isActive: true, isDemoTemplate: false } } });
    if (!patient) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    const replay = await tx.settingsChange.findUnique({ where: { patientId_requestKey: { patientId: patient.id, requestKey: parsed.requestKey } } });
    if (replay && replay.requestHash !== hash) throw new SettingsConflict();
    if (!replay) {
      const current = await readSettings(tx, patient.id, scope.clinicId);
      const version = parsed.kind === "profile" ? patient.profileVersion : patient.reminderVersion;
      if (version !== parsed.expectedVersion) throw new SettingsConflict();
      const changedFields: string[] = [];
      if (parsed.kind === "profile") {
        for (const key of Object.keys(parsed.personal) as (keyof typeof parsed.personal)[]) if (parsed.personal[key] !== current.personal[key]) changedFields.push(key);
        await tx.patient.update({ where: { id: patient.id }, data: { ...parsed.personal, dateOfBirth: new Date(`${parsed.personal.dateOfBirth}T00:00:00Z`), profileVersion: { increment: 1 } } });
        await tx.user.update({ where: { id: scope.userId }, data: { name: `${parsed.personal.firstName} ${parsed.personal.lastName}` } });
      } else {
        for (const key of Object.keys(parsed.reminders) as (keyof typeof parsed.reminders)[]) if (parsed.reminders[key] !== current.reminders[key]) changedFields.push(key);
        await tx.patient.update({ where: { id: patient.id }, data: { remindEmail: parsed.reminders.email, remindSms: parsed.reminders.text, remindRecord: parsed.reminders.record, remindCheckup: parsed.reminders.checkup, remindNews: parsed.reminders.news, reminderVersion: { increment: 1 } } });
      }
      await tx.settingsChange.create({ data: { patientId: patient.id, clinicId: scope.clinicId, actorUserId: scope.userId, kind: parsed.kind, version: version + 1, requestKey: parsed.requestKey, requestHash: hash, changedFields } });
    }
    return readSettings(tx, patient.id, scope.clinicId);
  });
};

export { getSettings, updateSettings, SettingsConflict };
