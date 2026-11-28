import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { getHealthProgress, healthAnswersSchema } from "../modules/onboarding/contracts";

const databaseReject = (error: unknown) => {
  let diagnostic = String(error);
  try { diagnostic += JSON.stringify(error); } catch { /* Never log database payloads. */ }
  return ["P2002", "P2003", "23514", "immutable", "published and active"].some((value) => diagnostic.includes(value));
};

const checkOnboarding = async () => {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  assertDevelopmentMaintenanceTarget(env);
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { saveOnboardingDraft, loadOnboardingDraft, DraftConflictError } = await import("../modules/onboarding/server");
  const suffix = randomUUID();
  const email = `m05-${suffix}@example.invalid`;
  const password = `M05!${randomUUID()}`;
  const clinicIds: string[] = [];
  const userIds: string[] = [];
  const baseURL = env.BETTER_AUTH_URL ?? env.APP_URL;
  const request = (endpoint: string, body: unknown, cookie?: string) => auth.handler(new Request(`${baseURL}/api/auth/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Origin: new URL(baseURL).origin, ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) }));
  const cookies = (response: Response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const initial = healthAnswersSchema.parse({ underDoctorCare: false, hadSurgery: true, surgeryDetails: "Synthetic surgery example", takesMedication: true, medicationDetails: "Synthetic medication example", allergies: ["PENICILLIN"], conditions: ["HIGH_BLOOD_PRESSURE"], smokesOrVapes: false, alcoholFrequency: "OCCASIONALLY" });

  try {
    const signup = await request("sign-up/email", { name: "M05 temporary patient", email, password });
    assert.equal(signup.status, 200);
    const user = await database.user.findUniqueOrThrow({ where: { email } });
    userIds.push(user.id);
    const otherUser = await database.user.create({ data: { id: randomUUID(), name: "M05 other patient", email: `m05-other-${suffix}@example.invalid` } });
    userIds.push(otherUser.id);
    const clinic = await database.clinic.create({ data: { slug: `m05-${suffix}`, name: "M05 temporary clinic" } });
    clinicIds.push(clinic.id);
    const otherClinic = await database.clinic.create({ data: { slug: `m05-other-${suffix}`, name: "M05 other clinic" } });
    clinicIds.push(otherClinic.id);
    const headers = new Headers({ Cookie: cookies(signup) });
    const input = { clinicId: clinic.id, expectedVersion: null, stage: "HEALTH", accountData: { firstName: "M05", lastName: "Temporary", email }, healthData: initial };
    const firstDraft = await saveOnboardingDraft(input, headers);
    await request("sign-out", {}, cookies(signup));
    const signin = await request("sign-in/email", { email, password });
    assert.equal(signin.status, 200);
    const resumedHeaders = new Headers({ Cookie: cookies(signin) });
    const resumed = await loadOnboardingDraft(resumedHeaders);
    assert.equal(resumed?.id, firstDraft.id);
    assert.equal(resumed?.stage, "HEALTH");
    assert.equal(getHealthProgress(healthAnswersSchema.parse(resumed?.healthData)).answered, 7);
    const updated = await saveOnboardingDraft({ ...input, expectedVersion: 1 }, resumedHeaders);
    assert.equal(updated.version, 2);
    await assert.rejects(() => saveOnboardingDraft({ ...input, expectedVersion: 1 }, resumedHeaders), DraftConflictError);
    await assert.rejects(() => saveOnboardingDraft({ ...input, expectedVersion: 2, accountData: { password: "must-not-persist" } }, resumedHeaders));
    await assert.rejects(() => database.onboardingDraft.update({ where: { id: firstDraft.id }, data: { accountData: { password: "must-not-persist" } } }), databaseReject);
    console.info("Passed: draft resume after login, optimistic version conflict, and password exclusion in service/database.");

    const patient = await database.patient.create({ data: { userId: user.id, clinicId: clinic.id, patientNumber: `M05-${suffix}`, firstName: "M05", lastName: "Temporary" } });
    const otherPatient = await database.patient.create({ data: { userId: otherUser.id, clinicId: otherClinic.id, patientNumber: `M05-other-${suffix}`, firstName: "M05", lastName: "Other" } });
    const profile = await database.healthProfile.create({ data: { patientId: patient.id, clinicId: clinic.id, ...initial } });
    assert.equal(getHealthProgress(profile).answered, 7);
    await assert.rejects(() => database.healthProfile.update({ where: { id: profile.id }, data: { allergies: ["NONE", "PENICILLIN"] } }), databaseReject);
    await assert.rejects(() => database.healthProfile.update({ where: { id: profile.id }, data: { submittedAt: new Date() } }), databaseReject);
    const submitted = await database.healthProfile.update({ where: { id: profile.id }, data: { submittedAt: new Date(), skippedQuestions: ["PREGNANCY", "LAST_VISIT", "BLEEDING_GUMS", "DENTAL_ANXIETY"] } });
    assert.equal(getHealthProgress(submitted).skipped, 4);
    await assert.rejects(() => database.healthProfile.create({ data: { patientId: otherPatient.id, clinicId: clinic.id } }), databaseReject);
    await database.emergencyContact.create({ data: { patientId: patient.id, clinicId: clinic.id, name: "M05 contact", relationship: "Test", phone: "+63 900 000 0000" } });
    await assert.rejects(() => database.emergencyContact.create({ data: { patientId: otherPatient.id, clinicId: clinic.id, name: "Other", relationship: "Test", phone: "+63 900 000 0000" } }), databaseReject);
    console.info("Passed: structured seven-answer profile, explicit skips, contradictory choice rejection, and clinic-bound health/contact records.");

    const document = [{ title: "Synthetic agreement", body: "Temporary test document, not a clinic agreement." }];
    const hash = createHash("sha256").update(JSON.stringify(document)).digest("hex");
    const v1 = await database.agreementVersion.create({ data: { clinicId: clinic.id, version: "test-1", title: "Synthetic agreement", content: document, contentHash: hash, publishedAt: new Date(Date.now() - 5000), isActive: true } });
    const acceptance = await database.agreementAcceptance.create({ data: { patientId: patient.id, clinicId: clinic.id, agreementVersionId: v1.id, idempotencyKey: randomUUID(), signedName: "M05 Temporary", agreedToTerms: true, examinationConsent: true } });
    await assert.rejects(() => database.agreementVersion.update({ where: { id: v1.id }, data: { title: "Changed after signing" } }), databaseReject);
    await assert.rejects(() => database.agreementAcceptance.update({ where: { id: acceptance.id }, data: { signedName: "Someone else" } }), databaseReject);
    await assert.rejects(() => database.agreementAcceptance.create({ data: { patientId: patient.id, clinicId: clinic.id, agreementVersionId: v1.id, idempotencyKey: randomUUID(), signedName: "M05 Temporary", agreedToTerms: true, examinationConsent: true } }), databaseReject);
    const v2 = await database.agreementVersion.create({ data: { clinicId: clinic.id, version: "test-2", title: "Synthetic agreement 2", content: document, contentHash: hash, publishedAt: new Date(Date.now() - 1000) } });
    await database.$transaction([database.agreementVersion.update({ where: { id: v1.id }, data: { isActive: false } }), database.agreementVersion.update({ where: { id: v2.id }, data: { isActive: true } })]);
    const second = await database.agreementAcceptance.create({ data: { patientId: patient.id, clinicId: clinic.id, agreementVersionId: v2.id, idempotencyKey: randomUUID(), signedName: "M05 New signature", agreedToTerms: true, examinationConsent: true } });
    const historical = await database.agreementAcceptance.findUniqueOrThrow({ where: { id: acceptance.id } });
    assert.equal(historical.signedName, "M05 Temporary");
    assert.equal(historical.acceptedAt.getTime(), acceptance.acceptedAt.getTime());
    await database.agreementAcceptance.update({ where: { id: second.id }, data: { withdrawnAt: new Date(), withdrawalReason: "Synthetic test" } });
    await assert.rejects(() => database.agreementAcceptance.update({ where: { id: second.id }, data: { withdrawnAt: null, withdrawalReason: null } }), databaseReject);
    assert.equal(await database.agreementAcceptance.count({ where: { patientId: patient.id } }), 2);
    console.info("Passed: published version/signature immutability, duplicate acceptance protection, version history, and one-way withdrawal.");
  } finally {
    if (clinicIds.length > 0) await database.$transaction(async (transaction) => {
      const scope = { clinicId: { in: clinicIds } };
      await transaction.agreementAcceptance.deleteMany({ where: scope });
      await transaction.healthProfile.deleteMany({ where: scope });
      await transaction.emergencyContact.deleteMany({ where: scope });
      await transaction.onboardingDraft.deleteMany({ where: scope });
      await transaction.agreementVersion.deleteMany({ where: scope });
      await transaction.patient.deleteMany({ where: scope });
      await transaction.clinic.deleteMany({ where: { id: { in: clinicIds } } });
    });
    await database.user.deleteMany({ where: { OR: [{ id: { in: userIds } }, { email }] } });
    await database.$disconnect();
    console.info("Temporary onboarding check records cleaned up.");
  }
};

checkOnboarding().catch(() => { console.error("Onboarding check failed. Review target, migrations, and contracts. Credentials and health payloads are hidden."); process.exitCode = 1; });
