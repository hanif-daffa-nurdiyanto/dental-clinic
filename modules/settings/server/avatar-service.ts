import "server-only";
import { randomUUID, createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { prepareAvatar } from "@/shared/server/storage/file-validation";
import { ownsStorageKey } from "@/shared/server/storage/keys";
import { putPrivateObject, getPrivateObject, StorageError } from "@/shared/server/storage/private-storage";
import { cleanupStoredObjects } from "@/shared/server/storage/cleanup";

const avatarUrl = (version: string) => `/api/account/avatar?v=${version}`;
const saveAvatar = async (file: File, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const bytes = await prepareAvatar(file);
  const version = randomUUID(); const storageKey = `avatars/${scope.clinicId}/${scope.patientId}/${version}.webp`;
  const checksum = createHash("sha256").update(bytes).digest("hex");
  await putPrivateObject(storageKey, bytes, "image/webp");
  let oldKey: string | undefined;
  try {
    await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
      await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR SHARE`;
      const patient = await tx.patient.findFirst({ where: { id: scope.patientId, userId: scope.userId, clinicId: scope.clinicId, isActive: true, onboardingStatus: "COMPLETED", clinic: { isActive: true, isDemoTemplate: false } } });
      if (!patient) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
      const previous = await tx.accountAvatar.findUnique({ where: { userId: scope.userId } }); oldKey = previous?.storageKey;
      await tx.accountAvatar.upsert({ where: { userId: scope.userId }, create: { userId: scope.userId, clinicId: scope.clinicId, patientId: scope.patientId, version, storageKey, byteSize: bytes.length, checksum }, update: { version, storageKey, byteSize: bytes.length, checksum } });
      await tx.user.update({ where: { id: scope.userId }, data: { image: avatarUrl(version) } });
      if (oldKey) await tx.storageDeletion.upsert({ where: { storageKey: oldKey }, create: { storageKey: oldKey }, update: {} });
    });
  } catch (error) {
    // Queue compensation; never remove an object that may have committed successfully.
    await database.storageDeletion.upsert({ where: { storageKey }, create: { storageKey }, update: {} }).catch(() => undefined);
    throw error;
  }
  if (oldKey) await cleanupStoredObjects(oldKey).catch(() => undefined);
  return { url: avatarUrl(version), version };
};
const getAvatar = async (version: string | undefined, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const row = await database.accountAvatar.findUnique({ where: { userId: scope.userId } });
  if (!row || row.patientId !== scope.patientId || row.clinicId !== scope.clinicId || (version && row.version !== version) || !ownsStorageKey(row.storageKey, "avatars", scope.clinicId, scope.patientId)) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
  const bytes = await getPrivateObject(row.storageKey);
  if (bytes.length !== row.byteSize || createHash("sha256").update(bytes).digest("hex") !== row.checksum) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
  return bytes;
};

export { saveAvatar, getAvatar };
