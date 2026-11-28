import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { loadEnvironment } from "./load-environment";

const checkAuth = async () => {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  assertDevelopmentMaintenanceTarget(env);
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { GET: meRoute } = await import("../app/api/me/route");
  const { GET: destinationRoute } = await import("../app/api/auth/destination/route");
  const { requireSession, requirePatient, requirePortalPatient, AuthorizationError } = await import("../shared/server/session");
  const suffix = randomUUID();
  const email = `m02-${suffix}@example.invalid`;
  const password = `M02!${randomUUID()}`;
  const baseURL = env.BETTER_AUTH_URL ?? env.APP_URL;
  const origin = new URL(baseURL).origin;
  let clinicId: string | undefined;
  const request = (endpoint: string, body: unknown, cookie?: string) => auth.handler(new Request(`${baseURL}/api/auth/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  }));
  const rejects = (status: number, code: string) => (error: unknown) => error instanceof AuthorizationError && error.status === status && error.code === code;

  try {
    await assert.rejects(() => requireSession(new Headers()), rejects(401, "UNAUTHENTICATED"));
    const anonymous = await meRoute(new Request(`${baseURL}/api/me`));
    assert.equal(anonymous.status, 401);
    assert.ok(anonymous.headers.get("cache-control")?.includes("no-store"));
    assert.equal((await destinationRoute(new Request(`${baseURL}/api/auth/destination`))).status, 401);
    const signup = await request("sign-up/email", { name: "M02 temporary test", email, password });
    assert.equal(signup.status, 200, "Auth signup handler failed.");
    const user = await database.user.findUniqueOrThrow({ where: { email }, select: { id: true } });
    const account = await database.account.findFirstOrThrow({ where: { userId: user.id, providerId: "credential" }, select: { password: true } });
    assert.ok(account.password && account.password !== password, "A password hash must be stored.");
    const wrong = await request("sign-in/email", { email, password: "invalid-password" });
    assert.equal(wrong.status, 401, "Wrong password should be rejected.");
    const signin = await request("sign-in/email", { email, password });
    assert.equal(signin.status, 200, "Auth signin handler failed.");
    const setCookies = signin.headers.getSetCookie();
    assert.ok(setCookies.some((value) => /session_token=/.test(value) && /httponly/i.test(value) && /samesite=lax/i.test(value)), "Session cookie attributes are missing.");
    assert.ok(setCookies.some((value) => /session_token=/.test(value) && /max-age=/i.test(value)), "Remembered sessions should use a persistent cookie.");
    const transient = await request("sign-in/email", { email, password, rememberMe: false });
    assert.equal(transient.status, 200);
    assert.ok(transient.headers.getSetCookie().some((value) => /session_token=/.test(value) && !/max-age=|expires=/i.test(value)), "Unchecked remember must create a browser-session cookie.");
    const cookie = setCookies.map((value) => value.split(";")[0]).join("; ");
    const requestHeaders = new Headers({ Cookie: cookie });
    const destination = async (returnTo = "/settings") => {
      const response = await destinationRoute(new Request(`${baseURL}/api/auth/destination?returnTo=${encodeURIComponent(returnTo)}`, { headers: requestHeaders }));
      assert.equal(response.status, 200);
      return (await response.json()).data.path;
    };
    const session = await requireSession(requestHeaders);
    assert.equal(session.user.id, user.id, "Session resolved the wrong principal.");
    await assert.rejects(() => requirePatient(requestHeaders), rejects(403, "PATIENT_PROFILE_REQUIRED"));
    const beforeProfile = await meRoute(new Request(`${baseURL}/api/me`, { headers: requestHeaders }));
    assert.equal(beforeProfile.status, 200);
    assert.equal((await beforeProfile.json()).data.patient, null);
    assert.equal(await destination(), "/create-account");
    const clinic = await database.clinic.create({ data: { slug: `m02-${suffix}`, name: "M02 temporary test clinic" } });
    clinicId = clinic.id;
    const patient = await database.patient.create({ data: { userId: user.id, clinicId, patientNumber: `TEST-${suffix}`, firstName: "M02", lastName: "Temporary" } });
    const principal = await requirePatient(requestHeaders);
    assert.equal(principal.patientId, patient.id);
    assert.equal(principal.clinicId, clinic.id);
    assert.equal(principal.onboardingStatus, "ACCOUNT_CREATED");
    assert.equal(await destination(), "/clinic-agreement");
    await assert.rejects(() => requirePortalPatient(requestHeaders), rejects(403, "ONBOARDING_REQUIRED"));
    await database.patient.update({ where: { id: patient.id }, data: { onboardingStatus: "AGREEMENT_ACCEPTED" } });
    assert.equal(await destination(), "/health-check");
    await database.patient.update({ where: { id: patient.id }, data: { onboardingStatus: "COMPLETED" } });
    assert.equal(await destination(), "/settings");
    assert.equal(await destination("https://untrusted.invalid"), "/");
    assert.equal((await requirePortalPatient(requestHeaders)).patientId, patient.id);
    const meResponse = await meRoute(new Request(`${baseURL}/api/me?patientId=not-the-current-patient`, { headers: requestHeaders }));
    assert.equal(meResponse.status, 200);
    const mePayload = await meResponse.json();
    assert.equal(mePayload.data.patient.id, patient.id);
    assert.equal(mePayload.data.user.id, user.id);
    assert.equal(mePayload.data.session.id, session.session.id);
    assert.ok(!JSON.stringify(mePayload).includes(session.session.token));
    assert.ok(!JSON.stringify(mePayload).includes(account.password));
    await database.patient.update({ where: { id: patient.id }, data: { isActive: false } });
    await assert.rejects(() => requirePatient(requestHeaders), rejects(403, "PATIENT_ACCESS_DISABLED"));
    const disabled = await meRoute(new Request(`${baseURL}/api/me`, { headers: requestHeaders }));
    assert.equal(disabled.status, 403);
    await database.patient.update({ where: { id: patient.id }, data: { isActive: true } });
    await assert.rejects(() => requireSession(new Headers({ Cookie: "dental.session_token=invalid" })), rejects(401, "UNAUTHENTICATED"));
    await database.session.updateMany({ where: { userId: user.id }, data: { expiresAt: new Date(0) } });
    await assert.rejects(() => requireSession(requestHeaders), rejects(401, "UNAUTHENTICATED"));
    const nextSignin = await request("sign-in/email", { email, password });
    assert.equal(nextSignin.status, 200);
    const nextCookie = nextSignin.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    const signout = await request("sign-out", {}, nextCookie);
    assert.equal(signout.status, 200);
    await assert.rejects(() => requireSession(new Headers({ Cookie: nextCookie })), rejects(401, "UNAUTHENTICATED"));
    console.info("Auth checks passed: credentials, remember/session cookies, scoped DTO/API guards, onboarding destinations, safe return path, inactive/expired sessions and signout revocation.");
  } finally {
    const user = await database.user.findUnique({ where: { email }, select: { id: true } });
    if (user) {
      await database.patient.deleteMany({ where: { userId: user.id } });
      await database.user.delete({ where: { id: user.id } });
    }
    if (clinicId) await database.clinic.delete({ where: { id: clinicId } });
    await database.$disconnect();
    console.info("Temporary auth check records cleaned up; no seed user retained.");
  }
};

checkAuth().catch(() => {
  console.error("Auth checks failed. Confirm development target, auth configuration and applied migrations. Request data and credentials are hidden.");
  process.exitCode = 1;
});
