import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkPrivateFiles = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { POST: upload, GET: avatar } = await import("../app/api/account/avatar/route");
  const { GET: download } = await import("../app/api/dental-record/files/[id]/download/route");
  const { GET: metadata } = await import("../app/api/dental-record/files/[id]/route");
  const { putPrivateObject, getPrivateObject } = await import("../shared/server/storage/private-storage");
  const { cleanupStoredObjects } = await import("../shared/server/storage/cleanup");
  const { createHash } = await import("node:crypto");
  const sharp = (await import("sharp")).default;
  const queued: string[] = [];
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m23-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M23 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const png = await sharp({ create: { width: 30, height: 30, channels: 3, background: "#0e4440" } }).png().toBuffer();
    const post = (file: File, headers = scopes[0], requestOrigin = origin) => { const body = new FormData(); body.set("file", file); return upload(new Request(`${origin}/api/account/avatar`, { method: "POST", headers: new Headers({ ...Object.fromEntries(headers), Origin: requestOrigin }), body })); };
    const valid = () => new File([new Uint8Array(png)], "../../unsafe-name.png", { type: "image/png" });
    assert.equal((await post(valid(), new Headers())).status, 401); assert.equal((await post(valid(), scopes[0], "https://other.invalid")).status, 403);
    assert.equal((await post(new File(["fake"], "fake.png", { type: "image/png" }))).status, 422);
    assert.equal((await post(new File([new Uint8Array(png)], "wrong.jpg", { type: "image/jpeg" }))).status, 422);
    assert.equal((await post(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png", { type: "image/png" }))).status, 422);
    const saved = await post(valid()); assert.equal(saved.status, 200); const photo = (await saved.json()).data;
    let row = await database.accountAvatar.findUniqueOrThrow({ where: { userId: users[0] } }); queued.push(row.storageKey); const oldKey = row.storageKey;
    const getAvatar = (url: string, headers = scopes[0]) => avatar(new Request(`${origin}${url}`, { headers }));
    const bytes = await getAvatar(photo.url); assert.equal(bytes.status, 200); assert.equal(bytes.headers.get("cache-control"), "private, no-store"); assert.equal(bytes.headers.get("content-type"), "image/webp"); assert.equal((await sharp(Buffer.from(await bytes.arrayBuffer())).metadata()).format, "webp");
    assert.equal((await getAvatar(photo.url, scopes[1])).status, 404); assert.equal((await getAvatar(photo.url, new Headers())).status, 401);
    const replaced = await post(valid()); assert.equal(replaced.status, 200); row = await database.accountAvatar.findUniqueOrThrow({ where: { userId: users[0] } }); queued.push(row.storageKey); assert.notEqual(row.storageKey, oldKey); await assert.rejects(getPrivateObject(oldKey)); assert.equal((await getAvatar(photo.url)).status, 404);
    const workspace = await database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: users[0] } });
    const file = await database.medicalFile.findFirstOrThrow({ where: { clinicId: workspace.clinicId } });
    const payload = Buffer.from("%PDF-1.4\nSynthetic private medical file check. Not a clinical record.\n%%EOF");
    const key = `medical/${file.clinicId}/${file.patientId}/${randomUUID()}.pdf`; queued.push(key);
    await putPrivateObject(key, payload, "application/pdf");
    await database.medicalFile.update({ where: { id: file.id }, data: { storageKey: key, byteSize: payload.length, checksum: createHash("sha256").update(payload).digest("hex"), mimeType: "application/pdf" } });
    const getFile = (id: string, headers = scopes[0]) => download(new Request(`${origin}/api/dental-record/files/${id}/download`, { headers }), { params: Promise.resolve({ id }) });
    const own = await getFile(file.id); assert.equal(own.status, 200); assert.equal(own.headers.get("content-type"), "application/pdf"); assert.ok(own.headers.get("content-disposition")?.startsWith("attachment;")); assert.deepEqual(Buffer.from(await own.arrayBuffer()), payload);
    const meta = await metadata(new Request(`${origin}/api/dental-record/files/${file.id}`, { headers: scopes[0] }), { params: Promise.resolve({ id: file.id }) }); assert.equal((await meta.json()).data.downloadable, true);
    const foreign = await getFile(file.id, scopes[1]); const missing = await getFile("does-not-exist", scopes[1]); assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json()); assert.equal((await getFile(file.id, new Headers())).status, 401);
    await database.medicalFile.update({ where: { id: file.id }, data: { checksum: "0".repeat(64) } }); assert.equal((await getFile(file.id)).status, 404);
    console.info("Passed: avatar MIME/size/bytes validation, persisted WebP, replacement cleanup, auth/origin/ownership, scoped private medical attachment, checksum rejection and downloadable metadata.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    for (const key of queued) { await database.storageDeletion.upsert({ where: { storageKey: key }, create: { storageKey: key }, update: {} }); await cleanupStoredObjects(key); }
    await database.$disconnect();
  }
};

checkPrivateFiles().catch(() => { console.error("Private file check failed; patient payloads hidden."); process.exitCode = 1; });
