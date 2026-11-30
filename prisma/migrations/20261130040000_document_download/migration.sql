-- CreateTable
CREATE TABLE "document_download" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "kind" VARCHAR(32) NOT NULL,
    "sourceId" TEXT,
    "sourceVersion" VARCHAR(128),
    "checksum" VARCHAR(64) NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "generatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_download_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "document_download_clinicId_idx" ON "document_download"("clinicId");

-- CreateIndex
CREATE INDEX "document_download_patientId_generatedAt_idx" ON "document_download"("patientId", "generatedAt");

-- AddForeignKey
ALTER TABLE "document_download" ADD CONSTRAINT "document_download_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;
