-- AlterTable
ALTER TABLE "user" ADD COLUMN     "portalClosedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "privacy_request" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "kind" VARCHAR(16) NOT NULL,
    "status" VARCHAR(32) NOT NULL,
    "requestKey" UUID NOT NULL,
    "payload" JSONB,
    "byteSize" INTEGER,
    "checksum" VARCHAR(64),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3),

    CONSTRAINT "privacy_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "privacy_audit" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "requestId" TEXT,
    "action" VARCHAR(32) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "privacy_audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "privacy_request_patientId_clinicId_createdAt_idx" ON "privacy_request"("patientId", "clinicId", "createdAt");

-- CreateIndex
CREATE INDEX "privacy_request_expiresAt_idx" ON "privacy_request"("expiresAt");

-- CreateIndex
CREATE INDEX "privacy_request_clinicId_idx" ON "privacy_request"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "privacy_request_patientId_requestKey_key" ON "privacy_request"("patientId", "requestKey");

-- CreateIndex
CREATE INDEX "privacy_audit_patientId_action_createdAt_idx" ON "privacy_audit"("patientId", "action", "createdAt");

-- CreateIndex
CREATE INDEX "privacy_audit_clinicId_idx" ON "privacy_audit"("clinicId");

-- AddForeignKey
ALTER TABLE "privacy_request" ADD CONSTRAINT "privacy_request_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_audit" ADD CONSTRAINT "privacy_audit_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE privacy_request ADD CONSTRAINT privacy_request_state CHECK (
  (kind = 'EXPORT' AND status IN ('READY', 'EXPIRED') AND "expiresAt" IS NOT NULL AND "byteSize" > 0 AND checksum ~ '^[0-9a-f]{64}$') OR
  (kind = 'CLOSE' AND status = 'CLOSED_DEMO' AND payload IS NULL AND "expiresAt" IS NULL)
);
-- Serialize new-session creation with closure so an in-flight login cannot escape revocation.
CREATE FUNCTION reject_closed_portal_session() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE closed_at timestamptz;
BEGIN
  SELECT "portalClosedAt" INTO closed_at FROM "user" WHERE id = NEW."userId" FOR SHARE;
  IF closed_at IS NOT NULL THEN RAISE EXCEPTION 'Account access unavailable' USING ERRCODE = '23514'; END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER session_closed_portal_guard BEFORE INSERT ON session FOR EACH ROW EXECUTE FUNCTION reject_closed_portal_session();
