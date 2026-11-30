import "server-only";
import { mkdir, readFile, writeFile, unlink, stat } from "node:fs/promises";
import { dirname, resolve, relative, isAbsolute } from "node:path";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { serverEnv } from "../env";
import { isPrivateKey } from "./keys";

const maxStoredBytes = 25 * 1024 * 1024;
class StorageError extends Error {
  constructor(readonly status: 404 | 422 | 503, readonly code: string, message: string) { super(message); }
}
const driver = () => serverEnv.STORAGE_DRIVER ?? (serverEnv.S3_ENDPOINT ? "s3" : "filesystem");
const localFile = (key: string) => {
  if (!isPrivateKey(key)) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
  const root = resolve(serverEnv.STORAGE_LOCAL_PATH);
  if (relative(resolve("public"), root) === "" || (!relative(resolve("public"), root).startsWith("..") && !isAbsolute(relative(resolve("public"), root)))) throw new StorageError(503, "STORAGE_UNAVAILABLE", "Private storage configuration is unavailable.");
  return resolve(root, key);
};
const s3 = () => {
  const env = serverEnv;
  if (!env.S3_ENDPOINT || !env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) throw new StorageError(503, "STORAGE_UNAVAILABLE", "Private storage is unavailable. Please try again.");
  return new S3Client({ endpoint: env.S3_ENDPOINT, region: env.S3_REGION ?? (new URL(env.S3_ENDPOINT).hostname.endsWith("r2.cloudflarestorage.com") ? "auto" : "us-east-1"), forcePathStyle: env.S3_FORCE_PATH_STYLE, followRegionRedirects: true, credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }, maxAttempts: 2, requestHandler: { requestTimeout: 10_000, connectionTimeout: 5_000 }, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" });
};
const storageOperation = async <T>(key: string, operation: (client: S3Client | null) => Promise<T>) => {
  if (!isPrivateKey(key)) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
  if (driver() === "filesystem" && serverEnv.NODE_ENV === "production") throw new StorageError(503, "STORAGE_UNAVAILABLE", "Private storage is unavailable.");
  const client = driver() === "s3" ? s3() : null;
  try { return await operation(client); }
  catch (error) {
    if (error instanceof StorageError) throw error;
    if (error && typeof error === "object" && (("code" in error && error.code === "ENOENT") || ("name" in error && ["NoSuchKey", "NotFound"].includes(String(error.name))))) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
    throw new StorageError(503, "STORAGE_UNAVAILABLE", "Private storage is unavailable. Please try again.");
  } finally { client?.destroy(); }
};
const putPrivateObject = (key: string, bytes: Uint8Array, contentType: string) => storageOperation(key, async (client) => {
  if (bytes.length === 0 || bytes.length > maxStoredBytes) throw new StorageError(422, "INVALID_FILE", "The file size is invalid.");
  if (client) { await client.send(new PutObjectCommand({ Bucket: serverEnv.S3_BUCKET, Key: key, Body: bytes, ContentType: contentType, CacheControl: "private, no-store" })); return; }
  const file = localFile(key); await mkdir(dirname(file), { recursive: true, mode: 0o700 }); await writeFile(file, bytes, { flag: "wx", mode: 0o600 });
});
const getPrivateObject = (key: string) => storageOperation(key, async (client) => {
  if (client) {
    const result = await client.send(new GetObjectCommand({ Bucket: serverEnv.S3_BUCKET, Key: key }));
    if (!result.Body || !result.ContentLength || result.ContentLength > maxStoredBytes) { if (result.Body && "destroy" in result.Body && typeof result.Body.destroy === "function") result.Body.destroy(); throw new StorageError(404, "FILE_NOT_FOUND", "File not found."); }
    return Buffer.from(await result.Body.transformToByteArray());
  }
  const file = localFile(key); if ((await stat(file)).size > maxStoredBytes) throw new StorageError(404, "FILE_NOT_FOUND", "File not found."); return readFile(file);
});
const deletePrivateObject = (key: string) => storageOperation(key, async (client) => {
  if (client) { await client.send(new DeleteObjectCommand({ Bucket: serverEnv.S3_BUCKET, Key: key })); return; }
  await unlink(localFile(key)).catch((error: unknown) => { if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error; });
});

export { putPrivateObject, getPrivateObject, deletePrivateObject, StorageError, maxStoredBytes };
