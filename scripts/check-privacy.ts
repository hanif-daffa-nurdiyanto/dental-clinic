import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkPrivacy = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client"); const { auth } = await import("../shared/server/auth"); const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server"); const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET: status, POST: requestExport } = await import("../app/api/privacy/exports/route");
  const { GET: download } = await import("../app/api/privacy/exports/[id]/route"); const { POST: close } = await import("../app/api/privacy/close/route");
  const origin = new URL(serverEnv.APP_URL).origin; const users: string[] = []; const scopes: Headers[] = []; const passwords: string[] = []; let normalClinic: string | undefined; let phase = "setup";
  const sign = (path: string, body: unknown, headers = new Headers({ Origin: origin })) => auth.handler(new Request(`${origin}/api/auth/${path}`, { method: "POST", headers: new Headers({ ...Object.fromEntries(headers), "Content-Type": "application/json" }), body: JSON.stringify(body) }));
  try {
    for (const n of [1, 2, 3]) {
      const password = `M30!${randomUUID()}`; passwords.push(password); const email = `m30-${n}-${randomUUID()}@example.invalid`;
      const response = await sign("sign-up/email", { email, name: "Synthetic privacy patient", password }); assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      const headers = new Headers({ Origin: origin, Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      if (n < 3) { await database.user.update({ where: { id: user.id }, data: { isDemo: true } }); await createDemoWorkspace(headers); }
      else { const clinic = await database.clinic.create({ data: { slug: `privacy-test-${randomUUID()}`, name: "Synthetic test clinic" } }); normalClinic = clinic.id; await database.patient.create({ data: { userId: user.id, clinicId: clinic.id, patientNumber: "SYNTHETIC", firstName: "Synthetic", lastName: "Normal", onboardingStatus: "COMPLETED" } }); }
    }
    const req = (headers = scopes[0], body?: unknown, query = "") => new Request(`${origin}/api/privacy/exports${query}`, { method: body ? "POST" : "GET", headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const read = async (headers = scopes[0]) => { const response = await status(req(headers)); assert.equal(response.status, 200); return (await response.json()).data; };
    const file = (id: string, headers = scopes[0]) => download(req(headers), { params: Promise.resolve({ id }) });
    phase = "reauth and export";
    const body = { requestKey: randomUUID(), password: passwords[0] };
    assert.equal((await requestExport(req(new Headers(), body))).status, 403);
    assert.equal((await requestExport(req(scopes[0], { ...body, password: "incorrect" }))).status, 403);
    assert.equal((await requestExport(req(scopes[0], { ...body, patientId: "foreign" }))).status, 422);
    const responses = await Promise.all([requestExport(req(scopes[0], body)), requestExport(req(scopes[0], body))]); assert.ok(responses.every((row) => row.status === 200));
    const row = (await responses[0].json()).data; assert.equal(row.status, "READY"); assert.equal((await read()).requests.length, 1); assert.equal((await read(scopes[1])).requests.length, 0);
    const response = await file(row.id); assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store"); assert.ok(response.headers.get("content-disposition")?.includes("attachment"));
    const snapshot = await response.json(); assert.equal(snapshot.teeth.length, 32); assert.equal(snapshot.visits.length, 2); assert.equal(snapshot.appointments.length, await database.appointment.count({ where: { patient: { userId: users[0] } } })); assert.ok(snapshot.agreements.length > 0);
    const checkKeys = (value: unknown) => { if (!value || typeof value !== "object") return; for (const [key, item] of Object.entries(value)) { assert.ok(!["password", "token", "storageKey", "checksum", "actorUserId", "accessToken", "refreshToken"].includes(key)); checkKeys(item); } }; checkKeys(snapshot);
    const foreign = await file(row.id, scopes[1]); const missing = await file("missing", scopes[1]); assert.equal(foreign.status, 404); assert.deepEqual(await foreign.json(), await missing.json()); assert.equal((await file(row.id, new Headers())).status, 401); assert.equal((await status(req(scopes[0], undefined, "?patientId=x"))).status, 422);
    phase = "expiry and normal policy gate";
    await database.privacyRequest.update({ where: { id: row.id }, data: { expiresAt: new Date(Date.now() - 1000) } }); assert.equal((await file(row.id)).status, 410); assert.equal((await read()).requests[0].status, "EXPIRED"); assert.equal((await database.privacyRequest.findUniqueOrThrow({ where: { id: row.id } })).payload, null);
    assert.equal((await read(scopes[2])).canCloseDemo, false); assert.equal((await close(req(scopes[2], { requestKey: randomUUID(), password: passwords[2], confirmation: "CLOSE" }))).status, 409); assert.equal((await database.user.findUniqueOrThrow({ where: { id: users[2] } })).portalClosedAt, null);
    phase = "reauth rate limit";
    for (let attempt = 0; attempt < 5; attempt++) assert.equal((await requestExport(req(scopes[1], { requestKey: randomUUID(), password: "incorrect" }))).status, 403);
    assert.equal((await requestExport(req(scopes[1], { requestKey: randomUUID(), password: passwords[1] }))).status, 429);
    phase = "demo closure and sessions";
    const user = await database.user.findUniqueOrThrow({ where: { id: users[0] } }); const extra = await sign("sign-in/email", { email: user.email, password: passwords[0] }); assert.equal(extra.status, 200); assert.equal(await database.session.count({ where: { userId: user.id } }), 2);
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: user.id } }); const visits = await database.visitSummary.count({ where: { patientId: patient.id } });
    const closure = { requestKey: randomUUID(), password: passwords[0], confirmation: "CLOSE" };
    assert.equal((await close(req(scopes[0], { ...closure, confirmation: "wrong" }))).status, 422); assert.equal((await close(req(scopes[0], { ...closure, password: "incorrect" }))).status, 403);
    assert.equal((await close(req(scopes[0], closure))).status, 200); assert.equal(await database.session.count({ where: { userId: user.id } }), 0); assert.ok((await database.user.findUniqueOrThrow({ where: { id: user.id } })).portalClosedAt); assert.equal((await database.patient.findUniqueOrThrow({ where: { id: patient.id } })).isActive, false); assert.equal(await database.visitSummary.count({ where: { patientId: patient.id } }), visits);
    assert.equal((await status(req(scopes[0]))).status, 401); assert.equal((await sign("sign-in/email", { email: user.email, password: passwords[0] })).status, 401);
    await assert.rejects(database.session.create({ data: { id: randomUUID(), userId: user.id, token: randomUUID(), expiresAt: new Date(Date.now() + 60000) } }));
    assert.equal(await database.privacyAudit.count({ where: { patientId: patient.id, action: "EXPORT_CREATED" } }), 1); assert.equal(await database.privacyAudit.count({ where: { patientId: patient.id, action: "EXPORT_DOWNLOADED" } }), 1); assert.equal(await database.privacyRequest.count({ where: { patientId: patient.id, status: "CLOSED_DEMO" } }), 1);
    console.info("Passed: reauthentication, concurrent idempotent export, scoped JSON/no secrets, expiry/purge, ownership/Origin, normal retention gate, explicit demo closure, all-session revocation, login denial, retained clinical records and audits.");
  } catch (error) { console.error(`Privacy check failed at ${phase} (${error instanceof Error ? error.name : "error"}); patient payloads hidden.`); process.exitCode = 1; }
  finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.patient.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    if (normalClinic) await database.clinic.delete({ where: { id: normalClinic } }); await database.$disconnect();
  }
};
void checkPrivacy().catch(() => { console.error("Privacy setup/cleanup failed; payloads hidden."); process.exitCode = 1; });
