import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkSettings = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET, PATCH } = await import("../app/api/account/settings/route");
  const { GET: emailMessage } = await import("../app/api/account/demo-email/route");
  const { getMe } = await import("../modules/auth/server/get-me");
  const origin = new URL(serverEnv.APP_URL).origin; const users: string[] = []; const scopes: Headers[] = []; let phase = "setup";
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const n of [1, 2]) {
      const email = `m25-${n}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "Synthetic patient", password: `M25!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Origin: origin, Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers); await createDemoWorkspace(headers);
    }
    const read = async (headers = scopes[0]) => { const response = await GET(new Request(`${origin}/api/account/settings`, { headers })); assert.equal(response.status, 200); return (await response.json()).data; };
    const patch = (body: unknown, headers = scopes[0]) => PATCH(new Request(`${origin}/api/account/settings`, { method: "PATCH", headers, body: JSON.stringify(body) }));
    const initial = await read(); const foreign = await read(scopes[1]);
    const body = { kind: "profile", expectedVersion: initial.profileVersion, requestKey: randomUUID(), personal: { ...initial.personal, firstName: "Synthetic", lastName: "Updated", dateOfBirth: "1991-03-14", mobile: "+639171234567", sex: "PREFER_NOT_TO_SAY", address: "25 Synthetic Street" } };
    phase = "profile concurrency";
    const saved = await Promise.all([patch(body), patch(body)]); assert.ok(saved.every((response) => response.status === 200));
    const updated = await read(); assert.equal(updated.profileVersion, initial.profileVersion + 1); assert.equal(updated.personal.firstName, "Synthetic"); assert.equal(updated.personal.address, body.personal.address); assert.equal(updated.email, initial.email);
    const identity = await getMe(scopes[0]); assert.equal(identity.user.name, "Synthetic Updated"); assert.equal(identity.patient?.mobile, body.personal.mobile);
    assert.equal((await patch({ ...body, personal: { ...body.personal, firstName: "Changed" } })).status, 409);
    assert.equal((await patch({ ...body, requestKey: randomUUID() })).status, 409);
    for (const personal of [{ ...body.personal, email: "injected@example.invalid" }, { ...body.personal, dateOfBirth: "2999-01-01" }, { ...body.personal, dateOfBirth: "1991-02-30" }, { ...body.personal, sex: "invalid" }, { ...body.personal, mobile: "bad" }]) assert.equal((await patch({ ...body, expectedVersion: updated.profileVersion, requestKey: randomUUID(), personal })).status, 422);
    phase = "reminders and scope";
    const reminders = { email: false, text: false, record: false, checkup: true, news: true };
    assert.equal((await patch({ kind: "reminders", expectedVersion: initial.reminderVersion, requestKey: randomUUID(), reminders })).status, 200);
    const final = await read(); assert.deepEqual(final.reminders, reminders); assert.equal(final.profileVersion, updated.profileVersion); assert.equal(final.reminderVersion, initial.reminderVersion + 1); assert.deepEqual(await read(scopes[1]), foreign);
    assert.equal(await database.settingsChange.count({ where: { actorUserId: users[0] } }), 2);
    assert.equal((await GET(new Request(`${origin}/api/account/settings?patientId=other`, { headers: scopes[0] }))).status, 422); assert.equal((await GET(new Request(`${origin}/api/account/settings`))).status, 401);
    assert.equal((await patch(body, new Headers({ Cookie: scopes[0].get("cookie")! }))).status, 403);
    phase = "native verified email flow";
    await database.user.update({ where: { id: users[0] }, data: { emailVerified: true } });
    const newEmail = `m25-updated-${randomUUID()}@example.invalid`;
    const change = await auth.handler(new Request(`${origin}/api/auth/change-email`, { method: "POST", headers: new Headers({ ...Object.fromEntries(scopes[0]), "Content-Type": "application/json" }), body: JSON.stringify({ newEmail, callbackURL: "/settings" }) })); assert.equal(change.status, 200);
    const message = async (headers = scopes[0]) => { const response = await emailMessage(new Request(`${origin}/api/account/demo-email`, { headers })); assert.equal(response.status, 200); return (await response.json()).data; };
    const first = await message(); assert.equal(first.stage, "current-email"); assert.equal((await read()).email, initial.email); assert.equal(await message(scopes[1]), null);
    assert.equal((await auth.handler(new Request(first.url, { headers: scopes[1] }))).status, 403);
    assert.equal((await auth.handler(new Request(first.url, { headers: scopes[0] }))).status, 302);
    const second = await message(); assert.equal(second.stage, "new-email"); assert.equal((await read()).email, initial.email);
    assert.equal((await auth.handler(new Request(second.url, { headers: scopes[0] }))).status, 302);
    assert.equal((await read()).email, newEmail); assert.equal(await message(), null);
    assert.equal((await auth.handler(new Request(second.url, { headers: scopes[0] }))).status, 403);
    console.info("Passed: persisted personal details/identity, five preferences, independent versions, idempotency/conflicts, validation/ownership/Origin guards, native two-stage email verification and session-bound demo links.");
  } catch (error) { console.error(`Settings check failed at ${phase}; payloads hidden (${error instanceof Error ? error.name : "error"}).`); process.exitCode = 1; }
  finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

void checkSettings().catch(() => { console.error("Settings setup/cleanup failed; payloads hidden."); process.exitCode = 1; });
