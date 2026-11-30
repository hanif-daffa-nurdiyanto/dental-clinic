-- CreateTable
CREATE TABLE "account_avatar" (
    "userId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "version" UUID NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "checksum" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_avatar_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "storage_deletion" (
    "id" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "storage_deletion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "account_avatar_storageKey_key" ON "account_avatar"("storageKey");

-- CreateIndex
CREATE INDEX "account_avatar_clinicId_idx" ON "account_avatar"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "storage_deletion_storageKey_key" ON "storage_deletion"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "patient_id_userId_clinicId_key" ON "patient"("id", "userId", "clinicId");

-- AddForeignKey
ALTER TABLE "account_avatar" ADD CONSTRAINT "account_avatar_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_avatar" ADD CONSTRAINT "account_avatar_patientId_userId_clinicId_fkey" FOREIGN KEY ("patientId", "userId", "clinicId") REFERENCES "patient"("id", "userId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;
