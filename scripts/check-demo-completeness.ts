import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const check = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client"); const { auth } = await import("../shared/server/auth"); const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server"); const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace"); const { getHome } = await import("../modules/home/server/home-service");
  const { GET: download } = await import("../app/api/dental-record/files/[id]/download/route"); const { POST: reset } = await import("../app/api/demo/reset/route"); const { getRecordHistory } = await import("../modules/dental-record/server/record-service");
  const origin = new URL(serverEnv.APP_URL).origin; const users: string[] = []; const scopes: Headers[] = []; let phase = "setup";
  try {
    for (const n of [1, 2]) { const email = `m32-${n}-${randomUUID()}@example.invalid`; const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "Synthetic asset tester", password: `M32!${randomUUID()}` }) })); assert.equal(response.status, 200); const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id); await database.user.update({ where: { id: user.id }, data: { isDemo: true } }); const headers = new Headers({ Origin: origin, Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers); await createDemoWorkspace(headers); }
    phase = "full data and owned synthetic download";
    const full = await getHome({}, scopes[0]); assert.equal(full.recentVisits.length, 2); assert.equal(full.teeth.recorded, 32); assert.equal(full.plan.total, 4); assert.ok(full.clinicAsset?.src.startsWith("/demo-assets/"));
    const history = await getRecordHistory({ tab: "files" }, scopes[0]); const file = history.items[0]; assert.equal(file.kind, "files"); if (file.kind !== "files") throw new Error("Expected file"); assert.equal(file.generatedExample, true); assert.equal(file.downloadable, true);
    const request = (headers: Headers) => new Request(`${origin}/api/dental-record/files/${file.id}/download`, { headers });
    const response = await download(request(scopes[0]), { params: Promise.resolve({ id: file.id }) }); assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store"); assert.ok(response.headers.get("content-disposition")?.includes("not-a-patient-image")); assert.equal((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).format, "png");
    assert.equal((await download(request(scopes[1]), { params: Promise.resolve({ id: file.id }) })).status, 404); assert.equal((await download(request(new Headers()), { params: Promise.resolve({ id: file.id }) })).status, 401);
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: users[0] } }); assert.equal(await database.clinicalReceipt.count({ where: { patientId: patient.id } }), 1);
    const post = (preset: string) => reset(new Request(`${origin}/api/demo/reset`, { method: "POST", headers: scopes[0], body: JSON.stringify({ confirm: true, preset }) }));
    phase = "empty/reset isolation";
    assert.equal((await post("invalid")).status, 422); assert.equal((await post("empty")).status, 200); const empty = await getHome({}, scopes[0]); assert.equal(empty.next, null); assert.equal(empty.recentVisits.length, 0); assert.equal(empty.teeth.counts.unrecorded, 32); assert.equal(empty.plan.total, 0); assert.equal((await getHome({}, scopes[1])).teeth.recorded, 32); assert.equal((await download(request(scopes[0]), { params: Promise.resolve({ id: file.id }) })).status, 404);
    assert.equal((await post("partial")).status, 429);
    phase = "partial preset";
    await database.demoWorkspace.update({ where: { ownerUserId: users[0] }, data: { lastResetAt: new Date(Date.now() - 61000) } }); assert.equal((await post("partial")).status, 200);
    const partial = await getHome({}, scopes[0]); assert.equal(partial.teeth.recorded, 5); assert.equal(partial.teeth.counts.unrecorded, 27); assert.equal(partial.recentVisits.length, 2); assert.equal((await database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: users[0] } })).dataPreset, "partial");
    console.info("Passed: complete demo visits/receipt/plan/assets, real synthetic PNG attachment, private ownership, empty/partial presets, reset cooldown, old resource invalidation and workspace isolation.");
  } catch (error) { console.error(`Demo completeness failed at ${phase} (${error instanceof Error ? error.name : "error"}); payloads hidden.`); process.exitCode = 1; }
  finally { for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); } await database.$disconnect(); }
};
void check().catch(() => { console.error("Demo checks setup/cleanup failed; payloads hidden."); process.exitCode = 1; });
