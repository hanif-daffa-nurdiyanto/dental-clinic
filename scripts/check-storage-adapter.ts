import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";

const checkStorageAdapter = async () => {
  loadEnvironment();
  const { putPrivateObject, getPrivateObject, deletePrivateObject } = await import("../shared/server/storage/private-storage");
  const { serverEnv } = await import("../shared/server/env");
  const key = `medical/storage-probe/${randomUUID()}/${randomUUID()}.pdf`;
  const bytes = Buffer.from("%PDF-1.4\nSynthetic storage connectivity probe, not a medical document.\n%%EOF");
  try {
    await putPrivateObject(key, bytes, "application/pdf");
    assert.deepEqual(await getPrivateObject(key), bytes);
    if (serverEnv.STORAGE_DRIVER !== "filesystem" && serverEnv.S3_ENDPOINT) {
      const url = new URL(serverEnv.S3_ENDPOINT);
      if (serverEnv.S3_FORCE_PATH_STYLE) url.pathname = `${url.pathname.replace(/\/$/, "")}/${serverEnv.S3_BUCKET}/${key}`;
      else { url.hostname = `${serverEnv.S3_BUCKET}.${url.hostname}`; url.pathname = `/${key}`; }
      const anonymous = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: "manual" });
      assert.ok([403, 404].includes(anonymous.status), "Storage object must not be anonymously readable through the S3 endpoint.");
      await anonymous.body?.cancel();
    }
    await assert.rejects(getPrivateObject("../public/test.pdf"));
    console.info("Passed: private adapter put/read, bytes match, traversal rejection and anonymous S3 read denied when configured.");
  } finally { await deletePrivateObject(key); }
};

checkStorageAdapter().catch(() => { console.error("Private storage adapter check failed; endpoint, keys and provider details hidden."); process.exitCode = 1; });
