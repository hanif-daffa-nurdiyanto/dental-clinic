-- AlterTable
ALTER TABLE "patient" ADD COLUMN     "address" VARCHAR(500),
ADD COLUMN     "profileVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "remindCheckup" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remindEmail" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remindNews" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remindRecord" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "remindSms" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reminderVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "sex" VARCHAR(32);

-- CreateTable
CREATE TABLE "settings_change" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "kind" VARCHAR(32) NOT NULL,
    "version" INTEGER NOT NULL,
    "requestKey" UUID NOT NULL,
    "requestHash" VARCHAR(64) NOT NULL,
    "changedFields" TEXT[],
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settings_change_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demo_email_message" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "accountEmail" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "stage" VARCHAR(32) NOT NULL,
    "url" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "demo_email_message_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "settings_change_clinicId_idx" ON "settings_change"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "settings_change_patientId_kind_version_key" ON "settings_change"("patientId", "kind", "version");

-- CreateIndex
CREATE UNIQUE INDEX "settings_change_patientId_requestKey_key" ON "settings_change"("patientId", "requestKey");

-- CreateIndex
CREATE INDEX "demo_email_message_clinicId_idx" ON "demo_email_message"("clinicId");

-- CreateIndex
CREATE INDEX "demo_email_message_userId_sessionId_expiresAt_idx" ON "demo_email_message"("userId", "sessionId", "expiresAt");

-- AddForeignKey
ALTER TABLE "settings_change" ADD CONSTRAINT "settings_change_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "demo_email_message" ADD CONSTRAINT "demo_email_message_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE patient ADD CONSTRAINT patient_settings_check CHECK ("profileVersion" > 0 AND "reminderVersion" > 0 AND (sex IS NULL OR sex IN ('FEMALE', 'MALE', 'PREFER_NOT_TO_SAY')));
ALTER TABLE settings_change ADD CONSTRAINT settings_change_values_check CHECK (version > 0 AND kind IN ('profile', 'reminders') AND "requestHash" ~ '^[0-9a-f]{64}$');
UPDATE patient p SET "remindEmail" = true, "remindSms" = true WHERE EXISTS (SELECT 1 FROM agreement_acceptance a WHERE a."patientId" = p.id AND a."clinicId" = p."clinicId" AND a."reminderConsent" AND a."withdrawnAt" IS NULL);
UPDATE patient p SET sex = 'FEMALE', address = '14 Demo Street, Synthetic City' FROM clinic c WHERE c.id = p."clinicId" AND c."isDemoTemplate" AND p."patientNumber" = 'DEMO-ANDREA';
