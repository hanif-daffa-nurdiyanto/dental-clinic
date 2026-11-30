import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { healthAnswersSchema } from "../modules/onboarding/contracts";
import { unansweredQuestions, getHealthProgress } from "../modules/onboarding/health-contracts";

const checkHealth = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { saveAccountProfile } = await import("../modules/onboarding/server/account-service");
  const { getAgreement, saveAgreement } = await import("../modules/onboarding/server/agreement-service");
  const { GET, POST } = await import("../app/api/onboarding/health/route");
  const { GET: profileRoute } = await import("../app/api/health-profile/route");
  const email = `m12-${randomUUID()}@example.invalid`;
  const password = `M12!${randomUUID()}`;
  const origin = new URL(serverEnv.APP_URL).origin;
  const authRequest = (path: string, data: unknown, cookie = "") => auth.handler(new Request(`${origin}/api/auth/${path}`, { method: "POST", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(data) }));
  const cookies = (response: Response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const request = (body: unknown, cookie: string, requestOrigin = origin) => new Request(`${origin}/api/onboarding/health`, { method: "POST", headers: { Origin: requestOrigin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  try {
    const signup = await authRequest("sign-up/email", { email, password, name: "M12 Patient" });
    assert.equal(signup.status, 200);
    let cookie = cookies(signup);
    const headers = new Headers({ Cookie: cookie });
    await saveAccountProfile({ email, firstName: "M12", lastName: "Patient", dateOfBirth: "1994-03-14", mobile: "+639175550142", expectedVersion: null }, headers);
    assert.equal((await GET(new Request(`${origin}/api/onboarding/health`, { headers }))).status, 403);
    const agreement = await getAgreement(headers);
    await saveAgreement({ ...agreement.form, agreement: true, examination: true, agreementVersionId: agreement.document.id, expectedVersion: agreement.draftVersion, action: "accept" }, headers);
    const loaded = await GET(new Request(`${origin}/api/onboarding/health`, { headers }));
    assert.equal(loaded.status, 200);
    const initial = (await loaded.json()).data;
    const answers = healthAnswersSchema.parse({ underDoctorCare: false, hadSurgery: false, surgeryDetails: "Must be cleared", takesMedication: true, medicationDetails: "Synthetic medicine example", allergies: ["NONE"], conditions: ["NONE"] });
    const body = { answers, expectedVersion: initial.version, action: "draft" };
    assert.equal((await POST(request(body, cookie, "https://untrusted.invalid"))).status, 403);
    assert.equal((await POST(request({ ...body, patientId: "someone-else" }, cookie))).status, 422);
    assert.equal((await POST(request({ ...body, answers: { ...answers, allergies: ["NONE", "LATEX"] } }, cookie))).status, 422);
    assert.equal((await POST(request({ ...body, action: "finish" }, cookie))).status, 422);
    const savedResponse = await POST(request(body, cookie));
    assert.equal(savedResponse.status, 200);
    const saved = (await savedResponse.json()).data;
    assert.equal(saved.answers.surgeryDetails, null);
    assert.equal(saved.answers.underDoctorCare, false);
    assert.deepEqual(saved.progress, getHealthProgress(saved.answers));
    assert.equal((await POST(request(body, cookie))).status, 409);
    await authRequest("sign-out", {}, cookie);
    const login = await authRequest("sign-in/email", { email, password });
    cookie = cookies(login); headers.set("Cookie", cookie);
    const resumed = (await (await GET(new Request(`${origin}/api/onboarding/health`, { headers }))).json()).data;
    assert.deepEqual(resumed.answers, saved.answers);
    const finishedAnswers = { ...saved.answers, skippedQuestions: unansweredQuestions(saved.answers) };
    const finish = { answers: finishedAnswers, expectedVersion: saved.version, action: "finish" };
    const [first, retry] = await Promise.all([POST(request(finish, cookie)), POST(request(finish, cookie))]);
    assert.equal(first.status, 200); assert.equal(retry.status, 200);
    assert.deepEqual((await first.json()).data, (await retry.json()).data);
    const user = await database.user.findUniqueOrThrow({ where: { email } });
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(patient.onboardingStatus, "COMPLETED");
    assert.equal(await database.healthProfile.count({ where: { patientId: patient.id } }), 1);
    const profile = await profileRoute(new Request(`${origin}/api/health-profile?patientId=someone-else`, { headers }));
    assert.equal(profile.status, 200);
    const dto = (await profile.json()).data;
    assert.deepEqual(dto.answers, finishedAnswers);
    assert.equal(dto.progress.answered, 5); assert.equal(dto.progress.skipped, 6);
    assert.ok(dto.submittedAt);
    assert.equal((await POST(request(body, cookie))).status, 403);
    assert.equal((await profileRoute(new Request(`${origin}/api/health-profile`))).status, 401);
    console.info("Passed: agreement gate, partial draft + login resume, false/null/exclusive values, conditional clearing, stale version, explicit skips, atomic/idempotent finish and scoped profile readback.");
  } finally {
    const user = await database.user.findUnique({ where: { email } });
    if (user) {
      const patient = await database.patient.findUnique({ where: { userId: user.id } });
      if (patient) { await database.healthProfile.deleteMany({ where: { patientId: patient.id } }); await database.agreementAcceptance.deleteMany({ where: { patientId: patient.id } }); await database.patient.delete({ where: { id: patient.id } }); }
      await database.user.delete({ where: { id: user.id } });
    }
    await database.$disconnect();
  }
};

checkHealth().catch(() => { console.error("Health onboarding check failed; health payloads and credentials hidden."); process.exitCode = 1; });
