import "server-only";
import { isSyntheticExample, renderSyntheticFile } from "@/modules/demo-assets/server/synthetic-file";
import { createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient } from "@/shared/server/session";
import { ownsStorageKey } from "@/shared/server/storage/keys";
import { getPrivateObject, StorageError } from "@/shared/server/storage/private-storage";
import { sniffType } from "@/shared/server/storage/file-validation";

const downloadMedicalFile = async (id: string, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const row = await database.medicalFile.findFirst({ where: { id, patientId: scope.patientId, clinicId: scope.clinicId, visit: { patientId: scope.patientId, clinicId: scope.clinicId } } });
  if (row && scope.workspaceId && isSyntheticExample(row)) return { bytes: await renderSyntheticFile(), contentType: "image/png", filename: "synthetic-demo-not-a-patient-image.png" };
  if (!row?.storageKey || !row.byteSize || !row.checksum || !ownsStorageKey(row.storageKey, "medical", scope.clinicId, scope.patientId)) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
  const bytes = await getPrivateObject(row.storageKey); const type = sniffType(bytes);
  if (!type || type !== row.mimeType || bytes.length !== row.byteSize || createHash("sha256").update(bytes).digest("hex") !== row.checksum) throw new StorageError(404, "FILE_NOT_FOUND", "File not found.");
  const extension = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[type];
  return { bytes, contentType: type, filename: `medical-file-${row.id.replace(/[^A-Za-z0-9_-]/g, "")}.${extension}` };
};

export { downloadMedicalFile };
