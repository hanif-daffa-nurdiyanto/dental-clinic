import "server-only";
import { database } from "../database/client";
import { deletePrivateObject } from "./private-storage";

const cleanupStoredObjects = async (storageKey?: string) => {
  const rows = await database.storageDeletion.findMany({ where: storageKey ? { storageKey } : { createdAt: { lt: new Date(Date.now() - 5 * 60_000) } }, take: 50, orderBy: { createdAt: "asc" } });
  let deleted = 0;
  for (const row of rows) {
    // Never remove a key that is still referenced, even if a queue row was left behind.
    if (await database.accountAvatar.findUnique({ where: { storageKey: row.storageKey } }) || await database.medicalFile.findUnique({ where: { storageKey: row.storageKey } })) continue;
    try { await deletePrivateObject(row.storageKey); await database.storageDeletion.deleteMany({ where: { id: row.id } }); deleted++; } catch { /* Retry later; provider details and object keys stay private. */ }
  }
  return { deleted, remaining: await database.storageDeletion.count() };
};

export { cleanupStoredObjects };
