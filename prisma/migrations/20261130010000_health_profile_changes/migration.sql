CREATE TABLE "health_profile_change" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "clinicId" TEXT NOT NULL,
  "actorUserId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "requestKey" UUID NOT NULL,
  "requestHash" VARCHAR(64) NOT NULL,
  "changedFields" TEXT[] NOT NULL,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "health_profile_change_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "health_profile_change_version_check" CHECK ("version" > 0)
);
CREATE UNIQUE INDEX "health_profile_change_patientId_version_key" ON "health_profile_change"("patientId", "version");
CREATE UNIQUE INDEX "health_profile_change_patientId_requestKey_key" ON "health_profile_change"("patientId", "requestKey");
CREATE INDEX "health_profile_change_clinicId_idx" ON "health_profile_change"("clinicId");
ALTER TABLE "health_profile_change" ADD CONSTRAINT "health_profile_change_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;
