import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkRegistration = async () => {
  loadEnvironment();
  assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { serverEnv } = await import("../shared/server/env");
  const { auth } = await import("../shared/server/auth");
  const { POST: account } = await import("../app/api/onboarding/account/route");
  const { GET: draft } = await import("../app/api/onboarding/draft/route");
  const oldMode = serverEnv.MODE_DEMO;
  serverEnv.MODE_DEMO = false;
  const email = `m10-${randomUUID()}@example.invalid`;
  const recoveryEmail = `m10-recovery-${randomUUID()}@example.invalid`;
  const password = `M10!${randomUUID()}`;
  const body = { firstName: "  M10   Test  ", lastName: " Patient ", email: email.toUpperCase(), dateOfBirth: "1994-03-14", mobile: "0917 555 0142", password, expectedVersion: null };
  const origin = new URL(serverEnv.APP_URL).origin;
  const request = (input: unknown, cookie = "", requestOrigin = origin) => new Request(`${serverEnv.APP_URL}/api/onboarding/account`, { method: "POST", headers: { Origin: requestOrigin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const cookies = (response: Response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const authRequest = (path: string, input: unknown, cookie = "") => auth.handler(new Request(`${serverEnv.APP_URL}/api/auth/${path}`, { method: "POST", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(input) }));
  try {
    assert.equal((await account(request(body, "", "https://untrusted.invalid"))).status, 403);
    for (const invalid of [{ password: "weak" }, { dateOfBirth: "2026-02-31" }, { mobile: "unknown" }, { clinicId: "seed-core-clinic" }]) assert.equal((await account(request({ ...body, ...invalid }))).status, 422);
    assert.equal((await authRequest("sign-up/email", { email, name: "Weak password test", password: "password" })).status, 400);
    const response = await account(request(body));
    assert.equal(response.status, 200);
    const result = (await response.json()).data;
    assert.equal(result.path, "/clinic-agreement");
    assert.equal(result.version, 1);
    const cookie = cookies(response);
    assert.ok(cookie.includes("session_token="));
    const user = await database.user.findUniqueOrThrow({ where: { email } });
    assert.equal(user.name, "M10 Test Patient");
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(patient.clinicId, serverEnv.REGISTRATION_CLINIC_ID);
    assert.equal(patient.mobile, "+639175550142");
    assert.equal(patient.onboardingStatus, "ACCOUNT_CREATED");
    const snapshot = await database.onboardingDraft.findUniqueOrThrow({ where: { userId: user.id } });
    assert.equal(JSON.stringify(snapshot).includes(password), false);
    assert.equal(JSON.stringify(snapshot).includes('"password"'), false);
    assert.equal((await account(request(body))).status, 409);
    const saved = await account(request({ ...body, firstName: "Updated", expectedVersion: 1 }, cookie));
    assert.equal(saved.status, 200);
    assert.equal((await account(request({ ...body, expectedVersion: 1 }, cookie))).status, 409);
    assert.equal(await database.patient.count({ where: { userId: user.id } }), 1);
    await authRequest("sign-out", {}, cookie);
    assert.equal((await authRequest("sign-in/email", { email, password: "x" })).status, 401);
    const login = await authRequest("sign-in/email", { email, password });
    assert.equal(login.status, 200);
    const resumed = await draft(new Request(`${serverEnv.APP_URL}/api/onboarding/draft?userId=someone-else`, { headers: { Cookie: cookies(login) } }));
    assert.equal(resumed.status, 200);
    const dto = (await resumed.json()).data;
    assert.equal(dto.account.firstName, "Updated");
    assert.equal(dto.version, 2);
    assert.equal(dto.stage, "AGREEMENT");
    assert.equal(JSON.stringify(dto).includes(password), false);

    // An auth success followed by a draft conflict keeps its session for recovery.
    const interrupted = await account(request({ ...body, email: recoveryEmail, expectedVersion: 99 }));
    assert.equal(interrupted.status, 409);
    assert.ok(cookies(interrupted).includes("session_token="));
    const retry = await account(request({ ...body, email: recoveryEmail, password: undefined }, cookies(interrupted)));
    assert.equal(retry.status, 200);
    console.info("Passed: real signup/profile, normalization, duplicate email, password/date/mobile validation, scoped resume, version conflict and authenticated setup recovery.");
  } finally {
    serverEnv.MODE_DEMO = oldMode;
    const users = await database.user.findMany({ where: { email: { in: [email, recoveryEmail] } }, select: { id: true } });
    for (const user of users) { await database.patient.deleteMany({ where: { userId: user.id } }); await database.user.delete({ where: { id: user.id } }); }
    await database.$disconnect();
  }
};

checkRegistration().catch(() => { console.error("Registration check failed; credentials and payloads hidden."); process.exitCode = 1; });
