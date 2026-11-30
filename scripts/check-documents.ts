import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkDocuments = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET: record } = await import("../app/api/documents/record/route");
  const { GET: visit } = await import("../app/api/documents/visits/[id]/route");
  const { GET: receipt } = await import("../app/api/documents/receipts/[id]/route");
  const { GET: agreement } = await import("../app/api/documents/agreements/[id]/route");
  const { GET: accepted } = await import("../app/api/documents/agreements/route");
  const { writeFile, mkdir } = await import("node:fs/promises");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m24-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M24 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const workspace = await database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: users[0] } });
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: users[0] } });
    const visitRow = await database.visitSummary.findFirstOrThrow({ where: { clinicId: workspace.clinicId } });
    const receiptRow = await database.clinicalReceipt.findFirstOrThrow({ where: { clinicId: workspace.clinicId } });
    const acceptance = await database.agreementAcceptance.findFirstOrThrow({ where: { clinicId: workspace.clinicId } });
    const request = (headers = scopes[0], query = "") => new Request(`${origin}/api/documents/test${query}`, { headers });
    await mkdir("/tmp/dental-m24", { recursive: true });
    const generated = async (name: string, response: Response) => {
      assert.equal(response.status, 200); assert.equal(response.headers.get("content-type"), "application/pdf"); assert.equal(response.headers.get("cache-control"), "private, no-store"); assert.ok(response.headers.get("content-disposition")?.startsWith("attachment;"));
      const bytes = Buffer.from(await response.arrayBuffer()); assert.ok(bytes.subarray(0,5).equals(Buffer.from("%PDF-"))); await writeFile(`/tmp/dental-m24/${name}.pdf`, bytes);
    };
    await generated("record", await record(request()));
    await generated("visit", await visit(request(), { params: Promise.resolve({ id: visitRow.id }) }));
    await generated("receipt", await receipt(request(), { params: Promise.resolve({ id: receiptRow.id }) }));
    // A new active agreement must not replace the version this patient signed.
    const signed = await database.agreementVersion.findUniqueOrThrow({ where: { id: acceptance.agreementVersionId } });
    await database.$transaction(async (tx) => { await tx.agreementVersion.update({ where: { id: signed.id }, data: { isActive: false } }); await tx.agreementVersion.create({ data: { clinicId: workspace.clinicId, version: "unaccepted-v2", title: "Unaccepted new version", content: [{ title: "New terms", body: "UNACCEPTED_NEW_TERMS_MUST_NOT_BE_EXPORTED" }], contentHash: "f".repeat(64), isActive: true, publishedAt: new Date() } }); });
    const list = await accepted(request()); assert.equal(list.status, 200); const rows = (await list.json()).data; assert.equal(rows[0].id, acceptance.id); assert.equal(rows[0].version, signed.version);
    await generated("agreement", await agreement(request(), { params: Promise.resolve({ id: acceptance.id }) }));
    const audit = await database.documentDownload.findMany({ where: { clinicId: workspace.clinicId } }); assert.equal(audit.length, 4); assert.ok(audit.every((row) => row.patientId === patient.id && row.actorUserId === users[0] && row.byteSize > 1000 && row.checksum.length === 64));
    assert.equal((await record(request(new Headers()))).status, 401); assert.equal((await record(request(scopes[0], "?patientId=other"))).status, 422);
    for (const [handler, id] of [[visit, visitRow.id], [receipt, receiptRow.id], [agreement, acceptance.id]] as const) {
      const foreign = await handler(request(scopes[1]), { params: Promise.resolve({ id }) }); const missing = await handler(request(scopes[1]), { params: Promise.resolve({ id: "does-not-exist" }) }); assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json()); assert.equal((await handler(request(new Headers()), { params: Promise.resolve({ id }) })).status, 401);
    }
    assert.equal((await receipt(request(), { params: Promise.resolve({ id: visitRow.id }) })).status, 404);
    assert.equal(await database.documentDownload.count({ where: { clinicId: workspace.clinicId } }), 4);
    console.info("Passed: four owned PDF attachments, generated audit hashes, accepted version preserved after new publication, auth/input guards and foreign/missing 404 without audit writes.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkDocuments().catch(() => { console.error("PDF document check failed; patient payloads hidden."); process.exitCode = 1; });
