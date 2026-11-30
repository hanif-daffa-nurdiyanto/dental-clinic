ALTER TABLE medical_file DROP CONSTRAINT medical_file_storage_check;
ALTER TABLE medical_file ADD CONSTRAINT medical_file_storage_check CHECK (
  ("storageKey" IS NULL AND "byteSize" IS NULL AND checksum IS NULL)
  OR ("storageKey" IS NOT NULL AND length(btrim("storageKey")) > 0 AND "storageKey" !~ '(^/|(^|/)\.\.(/|$)|^[a-zA-Z]+://)' AND "byteSize" IS NOT NULL AND "byteSize" > 0 AND checksum IS NOT NULL AND checksum ~ '^[0-9a-f]{64}$')
);
