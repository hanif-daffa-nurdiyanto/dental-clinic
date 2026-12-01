-- CreateTable
CREATE TABLE "notification" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "sourceKey" VARCHAR(200) NOT NULL,
    "kind" VARCHAR(32) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "target" VARCHAR(32) NOT NULL,
    "targetId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMPTZ(3),

    CONSTRAINT "notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notification_patientId_clinicId_createdAt_id_idx" ON "notification"("patientId", "clinicId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "notification_patientId_clinicId_readAt_idx" ON "notification"("patientId", "clinicId", "readAt");

-- CreateIndex
CREATE INDEX "notification_clinicId_idx" ON "notification"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "notification_patientId_sourceKey_key" ON "notification"("patientId", "sourceKey");

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE notification ADD CONSTRAINT notification_kind_check CHECK (kind IN ('appointment', 'record', 'receipt', 'health'));
ALTER TABLE notification ADD CONSTRAINT notification_target_check CHECK ((target IN ('appointment', 'visit') AND "targetId" IS NOT NULL) OR (target = 'health' AND "targetId" IS NULL));
