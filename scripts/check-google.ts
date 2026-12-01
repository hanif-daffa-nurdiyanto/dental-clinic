import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const check = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  // Test normal OAuth initiation locally without changing the user's .env or running server.
  process.env.MODE_DEMO = "false";
  const { database } = await import("../shared/server/database/client"); const { auth } = await import("../shared/server/auth"); const { serverEnv } = await import("../shared/server/env");
  const { getGoogleStatus } = await import("../modules/auth/google/server"); const { postLoginPath } = await import("../modules/auth/redirects"); const { getMe } = await import("../modules/auth/server/get-me");
  const origin = new URL(serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL).origin; const users: string[] = []; const scopes: Headers[] = []; let clinicId: string | undefined; let phase = "setup";
  const post = (path: string, body: unknown, headers = new Headers({ Origin: origin })) => auth.handler(new Request(`${origin}/api/auth/${path}`, { method: "POST", headers: new Headers({ ...Object.fromEntries(headers), "Content-Type": "application/json" }), body: JSON.stringify(body) }));
  try {
    assert.ok(serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET);
    const clinic = await database.clinic.create({ data: { slug: `google-check-${randomUUID()}`, name: "Synthetic OAuth test clinic" } }); clinicId = clinic.id;
    for (const n of [1, 2]) { const email = `m27-${n}-${randomUUID()}@example.invalid`; const response = await post("sign-up/email", { email, name: "Synthetic OAuth tester", password: `M27!${randomUUID()}` }); assert.equal(response.status, 200); const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id); scopes.push(new Headers({ Origin: origin, Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") })); if (n === 1) await database.patient.create({ data: { userId: user.id, clinicId: clinic.id, patientNumber: "SYNTHETIC", firstName: "Synthetic", lastName: "Tester", onboardingStatus: "COMPLETED" } }); }
    phase = "native OAuth initiation";
    const anonymous = await getGoogleStatus(new Headers()); assert.equal(anonymous.demo, false); assert.equal(anonymous.configured, true); assert.equal(anonymous.connected, false);
    const start = await post("sign-in/social", { provider: "google", callbackURL: "/auth/complete", errorCallbackURL: "/auth/google-error", disableRedirect: true }); assert.equal(start.status, 200); const url = new URL((await start.json()).url); assert.equal(url.origin, "https://accounts.google.com"); assert.equal(url.searchParams.get("redirect_uri"), `${origin}/api/auth/callback/google`); assert.ok(url.searchParams.get("state")); assert.ok(url.searchParams.get("code_challenge")); assert.equal(url.searchParams.has("client_secret"), false);
    assert.equal((await post("link-social", { provider: "google", callbackURL: "/auth/complete" })).status, 401);
    const link = await post("link-social", { provider: "google", callbackURL: "/auth/complete", errorCallbackURL: "/auth/google-error?intent=link", disableRedirect: true }, scopes[0]); assert.equal(link.status, 200); assert.equal((await getGoogleStatus(scopes[0])).connected, false);
    assert.equal(auth.options.account?.accountLinking?.disableImplicitLinking, true); assert.equal(auth.options.account?.accountLinking?.allowDifferentEmails, false); assert.equal(auth.options.account?.accountLinking?.allowUnlinkingAll, false);
    assert.equal((await post("get-access-token", { providerId: "google" }, scopes[0])).status, 404);
    assert.equal((await post("refresh-token", { providerId: "google" }, scopes[0])).status, 404);
    phase = "owned disconnect and last-method protection";
    const account = await database.account.create({ data: { id: randomUUID(), userId: users[0], accountId: `synthetic-${randomUUID()}`, providerId: "google" } });
    assert.equal((await getGoogleStatus(scopes[0])).canDisconnect, true);
    const foreign = await post("unlink-account", { accountId: account.id }, scopes[1]); assert.notEqual(foreign.status, 200); assert.ok(await database.account.findUnique({ where: { id: account.id } }));
    assert.equal((await post("unlink-account", { accountId: account.id }, scopes[0])).status, 200); assert.equal((await getGoogleStatus(scopes[0])).connected, false);
    const only = await database.account.create({ data: { id: randomUUID(), userId: users[0], accountId: `synthetic-only-${randomUUID()}`, providerId: "google" } }); await database.account.deleteMany({ where: { userId: users[0], providerId: "credential" } }); assert.equal((await getGoogleStatus(scopes[0])).canDisconnect, false); assert.equal((await post("unlink-account", { accountId: only.id }, scopes[0])).status, 400); assert.ok(await database.account.findUnique({ where: { id: only.id } }));
    phase = "onboarding, demo and callback guards";
    assert.equal(postLoginPath(await getMe(scopes[1]), "/settings"), "/create-account");
    await database.user.update({ where: { id: users[1] }, data: { isDemo: true } }); assert.equal((await getGoogleStatus(scopes[1])).demo, true); assert.equal((await post("link-social", { provider: "google" }, scopes[1])).status, 403); assert.equal((await post("sign-in/social", { provider: "google" }, scopes[1])).status, 403);
    const invalid = await auth.handler(new Request(`${origin}/api/auth/callback/google?code=synthetic-invalid&state=synthetic-invalid`)); assert.ok([302, 303].includes(invalid.status)); assert.ok(new URL(invalid.headers.get("location")!, origin).pathname.endsWith("/auth/google-error"));
    console.info("Passed: configured native OAuth URL/state/PKCE, explicit linking policy, no connected state on initiation, owned disconnect/last-method guard, onboarding redirect, demo denial and invalid callback. Real Google consent/token exchange still requires the user's Google login.");
  } catch (error) { console.error(`Google checks failed at ${phase} (${error instanceof Error ? error.name : "error"}); credentials/tokens hidden.`); process.exitCode = 1; }
  finally { for (const id of users) { await database.session.deleteMany({ where: { userId: id } }); await database.patient.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); } if (clinicId) await database.clinic.delete({ where: { id: clinicId } }); await database.$disconnect(); }
};
void check().catch(() => { console.error("Google checks setup/cleanup failed; credentials hidden."); process.exitCode = 1; });
