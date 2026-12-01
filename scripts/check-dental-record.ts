import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkDentalRecord = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET: overview } = await import("../app/api/dental-record/route");
  const { GET: history } = await import("../app/api/dental-record/history/route");
  const { GET: tooth } = await import("../app/api/dental-record/teeth/[number]/route");
  const { GET: file } = await import("../app/api/dental-record/files/[id]/route");
  const { GET: prescription } = await import("../app/api/dental-record/prescriptions/[id]/route");
  const { deleteClinicalRecords } = await import("../modules/clinical/server");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m21-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M21 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const request = (path: string, headers = scopes[0]) => new Request(`${origin}/api/dental-record${path}`, { headers });
    const data = async (response: Response) => { assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store"); return (await response.json()).data; };
    const chart = await data(await overview(request("")));
    assert.deepEqual(chart.counts, { HEALTHY: 25, FILLING: 3, WATCH: 2, CAVITY: 0, CROWN: 0, MISSING: 2, unrecorded: 0 });
    assert.equal(chart.teeth.length, 32); assert.equal(chart.isSynthetic, true); assert.deepEqual(chart.totals, { treatments: 4, files: 4, prescriptions: 1, visits: 2 });
    const pages: string[] = [];
    for (const page of [1, 2, 3, 4]) { const rows = await data(await history(request(`/history?tab=treatments&pageSize=1&page=${page}`))); assert.equal(rows.total, 4); assert.equal(rows.pages, 4); pages.push(rows.items[0].id); }
    assert.equal(new Set(pages).size, 4);
    const clamped = await data(await history(request("/history?tab=treatments&pageSize=1&page=99"))); assert.equal(clamped.page, 4);
    const toothData = await data(await tooth(request("/teeth/26"), { params: Promise.resolve({ number: "26" }) }));
    assert.equal(toothData.status, "FILLING"); assert.equal(toothData.number, 26); assert.equal(toothData.history.length, 1); assert.ok(toothData.history[0].description.includes("restoration"));
    const healthy = await data(await tooth(request("/teeth/11"), { params: Promise.resolve({ number: "11" }) })); assert.equal(healthy.status, "HEALTHY"); assert.equal(healthy.history.length, 0);
    const files = await data(await history(request("/history?tab=files"))); const rx = await data(await history(request("/history?tab=prescriptions")));
    assert.equal(files.total, 4); assert.equal(rx.total, 1);
    const ownFile = await data(await file(request(`/files/${files.items[0].id}`), { params: Promise.resolve({ id: files.items[0].id }) }));
    assert.equal(ownFile.downloadable, true); assert.equal(ownFile.generatedExample, true); assert.equal(ownFile.hasStoredFile, false); assert.equal("storageKey" in ownFile, false); assert.equal("checksum" in ownFile, false);
    const ownRx = await data(await prescription(request(`/prescriptions/${rx.items[0].id}`), { params: Promise.resolve({ id: rx.items[0].id }) })); assert.ok(ownRx.instructions.includes("Demonstration only"));
    for (const [handler, id] of [[file, files.items[0].id], [prescription, rx.items[0].id]] as const) {
      const foreign = await handler(request("", scopes[1]), { params: Promise.resolve({ id }) });
      const missing = await handler(request("", scopes[1]), { params: Promise.resolve({ id: "does-not-exist" }) });
      assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json());
      assert.equal((await handler(request("", new Headers()), { params: Promise.resolve({ id }) })).status, 401);
    }
    assert.equal((await overview(request("", new Headers()))).status, 401);
    assert.equal((await history(request("/history", new Headers()))).status, 401);
    assert.equal((await tooth(request("/teeth/26", new Headers()), { params: Promise.resolve({ number: "26" }) })).status, 401);
    assert.equal((await overview(request("?patientId=other"))).status, 422);
    assert.equal((await history(request("/history?clinicId=other"))).status, 422);
    assert.equal((await history(request("/history?pageSize=51"))).status, 422);
    assert.equal((await history(request("/history?tab=other"))).status, 422);
    assert.equal((await tooth(request("/teeth/19"), { params: Promise.resolve({ number: "19" }) })).status, 422);
    const otherTooth = await data(await tooth(request("/teeth/26", scopes[1]), { params: Promise.resolve({ number: "26" }) })); assert.notEqual(otherTooth.history[0].id, toothData.history[0].id);
    const workspace = await database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: users[1] } });
    await database.$transaction((tx) => deleteClinicalRecords(tx, workspace.clinicId));
    const empty = await data(await overview(request("", scopes[1]))); assert.equal(empty.counts.HEALTHY, 0); assert.equal(empty.counts.unrecorded, 32); assert.equal(empty.teeth.length, 0); assert.equal(empty.latestVisit, null);
    const emptyTooth = await data(await tooth(request("/teeth/36", scopes[1]), { params: Promise.resolve({ number: "36" }) })); assert.equal(emptyTooth.status, null); assert.equal(emptyTooth.total, 0);
    const emptyHistory = await data(await history(request("/history?tab=files", scopes[1]))); assert.equal(emptyHistory.total, 0); assert.deepEqual(emptyHistory.items, []);
    assert.deepEqual((await data(await overview(request("")))).counts, chart.counts);
    console.info("Passed: live chart/status/counts, selected tooth/history, stable paged treatments, file/prescription metadata, no storage keys, auth/input limits, foreign/missing 404, patient isolation and empty/unrecorded states.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkDentalRecord().catch(() => { console.error("Dental record check failed; patient payloads hidden."); process.exitCode = 1; });
