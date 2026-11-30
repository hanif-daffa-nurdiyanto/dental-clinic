import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkAgreement = async () => {
  loadEnvironment();
  assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { saveAccountProfile } = await import("../modules/onboarding/server/account-service");
  const { requireAcceptedAgreement } = await import("../modules/onboarding/server/agreement-service");
  const { GET, POST } = await import("../app/api/onboarding/agreement/route");
  const email = `m11-${randomUUID()}@example.invalid`;
  const password = `M11!${randomUUID()}`;
  const origin = new URL(serverEnv.APP_URL).origin;
  const request = (input: unknown, cookie = "", requestOrigin = origin) => new Request(`${serverEnv.APP_URL}/api/onboarding/agreement`, { method: "POST", headers: { Origin: requestOrigin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const cookies = (response: Response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  try {
    assert.equal((await GET(new Request(`${serverEnv.APP_URL}/api/onboarding/agreement`))).status, 401);
    const signup = await auth.handler(new Request(`${serverEnv.APP_URL}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, password, name: "M11 Patient" }) }));
    assert.equal(signup.status, 200);
    let cookie = cookies(signup);
    const headers = new Headers({ Cookie: cookie });
    await saveAccountProfile({ email, firstName: "M11", lastName: "Patient", dateOfBirth: "1994-03-14", mobile: "+639175550142", expectedVersion: null }, headers);
    const user = await database.user.findUniqueOrThrow({ where: { email } });
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: user.id } });
    const get = async () => {
      const response = await GET(new Request(`${serverEnv.APP_URL}/api/onboarding/agreement?patientId=someone-else`, { headers }));
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      return (await response.json()).data;
    };
    const initial = await get();
    assert.ok(initial.document.sections.length > 0);
    assert.equal(initial.acceptance, null);
    await assert.rejects(() => requireAcceptedAgreement(headers));
    const form = { agreementVersionId: initial.document.id, expectedVersion: initial.draftVersion, agreement: true, examination: false, reminders: false, signature: "M11 Patient", action: "draft" };
    assert.equal((await POST(request(form, cookie, "https://untrusted.invalid"))).status, 403);
    assert.equal((await POST(request({ ...form, patientId: "other" }, cookie))).status, 422);
    assert.equal((await POST(request({ ...form, action: "accept" }, cookie))).status, 422);
    const saved = await POST(request(form, cookie));
    assert.equal(saved.status, 200);
    assert.equal((await get()).form.examination, false);
    assert.equal(await database.agreementAcceptance.count({ where: { patientId: patient.id } }), 0);
    assert.equal((await POST(request(form, cookie))).status, 409);
    await auth.handler(new Request(`${serverEnv.APP_URL}/api/auth/sign-out`, { method: "POST", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" }, body: "{}" }));
    const login = await auth.handler(new Request(`${serverEnv.APP_URL}/api/auth/sign-in/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) }));
    assert.equal(login.status, 200);
    cookie = cookies(login); headers.set("Cookie", cookie);
    const updated = await get();
    assert.equal(updated.form.agreement, true);
    assert.equal(updated.form.examination, false);
    await assert.rejects(() => requireAcceptedAgreement(headers));
    const acceptedInput = { ...form, examination: true, action: "accept", expectedVersion: updated.draftVersion };
    assert.equal((await POST(request({ ...acceptedInput, agreementVersionId: "seed-core-agreement-v1" }, cookie))).status, 409);
    const [first, retry] = await Promise.all([POST(request(acceptedInput, cookie)), POST(request(acceptedInput, cookie))]);
    assert.equal(first.status, 200); assert.equal(retry.status, 200);
    const firstData = (await first.json()).data;
    assert.deepEqual((await retry.json()).data, firstData);
    assert.equal(await database.agreementAcceptance.count({ where: { patientId: patient.id } }), 1);
    const record = await database.agreementAcceptance.findFirstOrThrow({ where: { patientId: patient.id } });
    assert.equal(record.reminderConsent, false);
    assert.equal(record.signedName, "M11 Patient");
    assert.equal(record.acceptedAt.toISOString(), firstData.acceptedAt);
    assert.equal((await database.patient.findUniqueOrThrow({ where: { id: patient.id } })).onboardingStatus, "AGREEMENT_ACCEPTED");
    assert.equal((await database.onboardingDraft.findUniqueOrThrow({ where: { userId: user.id } })).stage, "HEALTH");
    assert.equal((await requireAcceptedAgreement(headers)).patientId, patient.id);
    assert.equal((await POST(request({ ...acceptedInput, signature: "Different signer" }, cookie))).status, 409);
    assert.equal((await get()).acceptance.acceptedAt, firstData.acceptedAt);
    // Withdrawal cannot leave the health gate open based on status alone.
    await database.agreementAcceptance.update({ where: { id: record.id }, data: { withdrawnAt: new Date(), withdrawalReason: "Synthetic test withdrawal" } });
    await assert.rejects(() => requireAcceptedAgreement(headers));
    console.info("Passed: scoped active document, partial draft/resume, required consent, stale version, cross-clinic input, concurrent idempotent acceptance, optional opt-out, server timestamps, immutable signature and health gate.");
  } finally {
    const user = await database.user.findUnique({ where: { email } });
    if (user) {
      const patient = await database.patient.findUnique({ where: { userId: user.id } });
      if (patient) { await database.agreementAcceptance.deleteMany({ where: { patientId: patient.id } }); await database.patient.delete({ where: { id: patient.id } }); }
      await database.user.delete({ where: { id: user.id } });
    }
    await database.$disconnect();
  }
};

checkAgreement().catch(() => { console.error("Agreement check failed; signatures and sensitive payloads hidden."); process.exitCode = 1; });
