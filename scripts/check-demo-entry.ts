import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { demoEntrySchema } from "../modules/demo/contracts";

const checkEntry = async () => {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  assertDevelopmentMaintenanceTarget(env);
  assert.equal(env.MODE_DEMO, true);
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { requirePatient } = await import("../shared/server/session");
  const { POST: entry } = await import("../app/api/demo/entry/route");
  const { POST: activate } = await import("../app/api/demo/activate/route");
  const { resetDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const ids: string[] = [];
  const origin = new URL(env.APP_URL).origin;
  const request = (path: string, body: unknown, cookie = "", requestOrigin = origin) => new Request(`${env.APP_URL}${path}`, { method: "POST", headers: { Origin: requestOrigin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const cookies = (response: Response) => response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  const track = async (email: string) => { const user = await database.user.findUniqueOrThrow({ where: { email } }); ids.push(user.id); return user; };
  try {
    assert.equal((await entry(request("/api/demo/entry", { kind: "login" }, "", "https://untrusted.invalid"))).status, 403);
    const firstResponse = await entry(request("/api/demo/entry", { kind: "login" }));
    assert.equal(firstResponse.status, 200);
    assert.equal(firstResponse.headers.get("cache-control"), "private, no-store");
    assert.ok(firstResponse.headers.get("set-cookie")?.includes("HttpOnly"));
    const first = demoEntrySchema.parse((await firstResponse.json()).data);
    assert.equal(first.active, false);
    if (first.active) throw new Error("Unexpected active session.");
    const firstUser = await track(first.credentials.email);
    assert.equal(firstUser.isDemo, true);
    assert.notEqual((await database.account.findFirstOrThrow({ where: { userId: firstUser.id } })).password, first.credentials.password);
    const entryCookie = cookies(firstResponse);
    assert.ok(!entryCookie.includes(first.credentials.password));
    const repeatResponse = await entry(request("/api/demo/entry", { kind: "login" }, entryCookie));
    assert.deepEqual((await repeatResponse.json()).data, first);
    const invalidLogin = await auth.handler(request("/api/auth/sign-in/email", { email: first.credentials.email, password: "Invalid8!password" }));
    assert.equal(invalidLogin.status, 401);
    const login = await auth.handler(request("/api/auth/sign-in/email", first.credentials));
    assert.equal(login.status, 200);
    const loginCookie = `${entryCookie}; ${cookies(login)}`;
    assert.equal((await activate(request("/api/demo/activate", { kind: "register" }, loginCookie))).status, 403);
    assert.equal((await activate(request("/api/demo/activate", { kind: "login" }, cookies(login)))).status, 403);
    assert.equal((await activate(request("/api/demo/activate", { kind: "login" }, loginCookie))).status, 200);
    const scope = await requirePatient(new Headers({ Cookie: loginCookie }));
    assert.equal(await database.appointment.count({ where: { clinicId: scope.clinicId } }), 6);
    const activeResponse = await entry(request("/api/demo/entry", { kind: "login" }, loginCookie));
    assert.deepEqual((await activeResponse.json()).data, { active: true, kind: "login" });
    assert.equal(activeResponse.headers.get("set-cookie"), null);

    const registrationResponse = await entry(request("/api/demo/entry", { kind: "register" }));
    assert.equal(registrationResponse.status, 200);
    const registration = demoEntrySchema.parse((await registrationResponse.json()).data);
    if (registration.active) throw new Error("Unexpected active registration.");
    const registrationUser = await track(registration.credentials.email);
    assert.notEqual(registrationUser.id, firstUser.id);
    const registrationLogin = await auth.handler(request("/api/auth/sign-in/email", registration.credentials));
    assert.equal(registrationLogin.status, 200);
    const registrationCookie = `${cookies(registrationResponse)}; ${cookies(registrationLogin)}`;
    assert.equal((await activate(request("/api/demo/activate", { kind: "register" }, registrationCookie))).status, 200);
    const registrationHeaders = new Headers({ Cookie: registrationCookie });
    const registrationScope = await requirePatient(registrationHeaders);
    assert.equal(registrationScope.onboardingStatus, "ACCOUNT_CREATED");
    assert.equal(await database.appointment.count({ where: { clinicId: registrationScope.clinicId } }), 0);
    const draft = await database.onboardingDraft.findUniqueOrThrow({ where: { userId: registrationUser.id } });
    assert.equal((draft.accountData as { email: string }).email, registration.credentials.email);
    assert.equal(JSON.stringify(draft).includes(registration.credentials.password), false);
    const reset = await resetDemoWorkspace(registrationHeaders);
    assert.equal((await database.demoWorkspace.findUniqueOrThrow({ where: { id: reset.workspaceId } })).scenario, "REGISTRATION");

    const normalEmail = `m08-normal-${randomUUID()}@example.invalid`;
    const normal = await auth.handler(request("/api/auth/sign-up/email", { name: "M08 normal session", email: normalEmail, password: `Normal8!${randomUUID()}` }));
    assert.equal(normal.status, 200);
    const normalUser = await track(normalEmail);
    assert.equal(normalUser.isDemo, false);
    const normalResponse = await entry(request("/api/demo/entry", { kind: "login" }, cookies(normal)));
    assert.deepEqual((await normalResponse.json()).data, { active: true, kind: "login" });
    assert.equal(normalResponse.headers.get("set-cookie"), null);
    assert.equal((await auth.api.getSession({ headers: new Headers({ Cookie: cookies(normal) }) }))?.user.id, normalUser.id);
    serverEnv.MODE_DEMO = false;
    try {
      assert.equal((await entry(request("/api/demo/entry", { kind: "login" }))).status, 403);
      assert.equal((await activate(request("/api/demo/activate", { kind: "login" }, loginCookie))).status, 403);
    } finally { serverEnv.MODE_DEMO = true; }
    console.info("Passed: unique/reused private credentials, official auth, portal and registration scopes, reset scenario, normal-session preservation, origin/cookie guards, and disabled mode.");
  } finally {
    for (const id of ids) {
      const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } });
      if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace));
      await database.session.deleteMany({ where: { userId: id } });
      await database.user.deleteMany({ where: { id } });
    }
    await database.$disconnect();
  }
};

checkEntry().catch(() => { console.error("Demo entry check failed; credentials and payloads are hidden."); process.exitCode = 1; });
