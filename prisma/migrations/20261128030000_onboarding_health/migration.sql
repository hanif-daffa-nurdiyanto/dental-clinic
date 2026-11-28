-- Onboarding/consent history safeguards, applied atomically.
BEGIN;
-- CreateEnum
CREATE TYPE "OnboardingStage" AS ENUM ('ACCOUNT', 'AGREEMENT', 'HEALTH');

-- CreateEnum
CREATE TYPE "Allergy" AS ENUM ('PENICILLIN', 'LATEX', 'LOCAL_ANESTHETIC', 'ASPIRIN_NSAIDS', 'OTHER', 'NONE');

-- CreateEnum
CREATE TYPE "MedicalCondition" AS ENUM ('HIGH_BLOOD_PRESSURE', 'DIABETES', 'HEART_CONDITION', 'ASTHMA', 'BLEEDING_DISORDER', 'HEPATITIS', 'EPILEPSY', 'THYROID_PROBLEM', 'KIDNEY_DISEASE', 'NONE');

-- CreateEnum
CREATE TYPE "AlcoholFrequency" AS ENUM ('NEVER', 'OCCASIONALLY', 'WEEKLY', 'DAILY');

-- CreateEnum
CREATE TYPE "DentalVisitRecency" AS ENUM ('WITHIN_6_MONTHS', 'SIX_TO_TWELVE_MONTHS', 'ONE_TO_TWO_YEARS', 'OVER_TWO_YEARS', 'UNSURE');

-- CreateEnum
CREATE TYPE "HealthQuestionKey" AS ENUM ('DOCTOR_CARE', 'SURGERY', 'MEDICATION', 'ALLERGIES', 'CONDITIONS', 'SMOKING', 'ALCOHOL', 'PREGNANCY', 'LAST_VISIT', 'BLEEDING_GUMS', 'DENTAL_ANXIETY');

-- CreateTable
CREATE TABLE "onboarding_draft" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "stage" "OnboardingStage" NOT NULL DEFAULT 'ACCOUNT',
    "schemaVersion" INTEGER NOT NULL DEFAULT 1,
    "version" INTEGER NOT NULL DEFAULT 1,
    "accountData" JSONB NOT NULL DEFAULT '{}',
    "agreementData" JSONB NOT NULL DEFAULT '{}',
    "healthData" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarding_draft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agreement_version" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "version" VARCHAR(64) NOT NULL,
    "title" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "contentHash" VARCHAR(64) NOT NULL,
    "publishedAt" TIMESTAMPTZ(3),
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agreement_version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agreement_acceptance" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "agreementVersionId" TEXT NOT NULL,
    "idempotencyKey" VARCHAR(128) NOT NULL,
    "signedName" VARCHAR(200) NOT NULL,
    "agreedToTerms" BOOLEAN NOT NULL,
    "examinationConsent" BOOLEAN NOT NULL,
    "reminderConsent" BOOLEAN NOT NULL DEFAULT false,
    "acceptedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMPTZ(3),
    "withdrawalReason" VARCHAR(1000),

    CONSTRAINT "agreement_acceptance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "health_profile" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "underDoctorCare" BOOLEAN,
    "hadSurgery" BOOLEAN,
    "surgeryDetails" VARCHAR(2000),
    "takesMedication" BOOLEAN,
    "medicationDetails" VARCHAR(2000),
    "allergies" "Allergy"[] DEFAULT ARRAY[]::"Allergy"[],
    "conditions" "MedicalCondition"[] DEFAULT ARRAY[]::"MedicalCondition"[],
    "smokesOrVapes" BOOLEAN,
    "alcoholFrequency" "AlcoholFrequency",
    "pregnantOrNursing" BOOLEAN,
    "lastDentalVisit" "DentalVisitRecency",
    "bleedingGums" BOOLEAN,
    "dentalAnxiety" BOOLEAN,
    "skippedQuestions" "HealthQuestionKey"[] DEFAULT ARRAY[]::"HealthQuestionKey"[],
    "submittedAt" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_contact" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "relationship" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emergency_contact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_draft_userId_key" ON "onboarding_draft"("userId");

-- CreateIndex
CREATE INDEX "onboarding_draft_clinicId_updatedAt_idx" ON "onboarding_draft"("clinicId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_version_id_clinicId_key" ON "agreement_version"("id", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_version_clinicId_version_key" ON "agreement_version"("clinicId", "version");

-- CreateIndex
CREATE INDEX "agreement_acceptance_patientId_acceptedAt_idx" ON "agreement_acceptance"("patientId", "acceptedAt");

-- CreateIndex
CREATE INDEX "agreement_acceptance_agreementVersionId_idx" ON "agreement_acceptance"("agreementVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_acceptance_patientId_idempotencyKey_key" ON "agreement_acceptance"("patientId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "health_profile_patientId_key" ON "health_profile"("patientId");

-- CreateIndex
CREATE INDEX "health_profile_clinicId_idx" ON "health_profile"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "health_profile_patientId_clinicId_key" ON "health_profile"("patientId", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "emergency_contact_patientId_key" ON "emergency_contact"("patientId");

-- CreateIndex
CREATE INDEX "emergency_contact_clinicId_idx" ON "emergency_contact"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "emergency_contact_patientId_clinicId_key" ON "emergency_contact"("patientId", "clinicId");

-- AddForeignKey
ALTER TABLE "onboarding_draft" ADD CONSTRAINT "onboarding_draft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_draft" ADD CONSTRAINT "onboarding_draft_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agreement_acceptance" ADD CONSTRAINT "agreement_acceptance_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agreement_acceptance" ADD CONSTRAINT "agreement_acceptance_agreementVersionId_clinicId_fkey" FOREIGN KEY ("agreementVersionId", "clinicId") REFERENCES "agreement_version"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "health_profile" ADD CONSTRAINT "health_profile_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "emergency_contact" ADD CONSTRAINT "emergency_contact_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE FUNCTION onboarding_unique_values(items anyarray) RETURNS boolean
LANGUAGE SQL IMMUTABLE STRICT AS $$
  SELECT cardinality(items) = (SELECT count(DISTINCT item) FROM unnest(items) AS item);
$$;
ALTER TABLE "onboarding_draft" ADD CONSTRAINT "onboarding_draft_payload_check" CHECK (
  "version" > 0 AND "schemaVersion" = 1
  AND jsonb_typeof("accountData") = 'object'
  AND "accountData" - ARRAY['firstName','lastName','dateOfBirth','mobile','email'] = '{}'::jsonb
  AND jsonb_typeof("agreementData") = 'object'
  AND "agreementData" - ARRAY['agreementVersionId','agreement','examination','reminders','signature'] = '{}'::jsonb
  AND jsonb_typeof("healthData") = 'object'
  AND "healthData" - ARRAY['underDoctorCare','hadSurgery','surgeryDetails','takesMedication','medicationDetails','allergies','conditions','smokesOrVapes','alcoholFrequency','pregnantOrNursing','lastDentalVisit','bleedingGums','dentalAnxiety','skippedQuestions'] = '{}'::jsonb
);
ALTER TABLE "agreement_version" ADD CONSTRAINT "agreement_version_content_check" CHECK (
  length(btrim("version")) > 0 AND length(btrim("title")) > 0
  AND jsonb_typeof("content") = 'array' AND jsonb_array_length("content") > 0
  AND "contentHash" ~ '^[0-9a-f]{64}$' AND (NOT "isActive" OR "publishedAt" IS NOT NULL)
);
CREATE UNIQUE INDEX "agreement_version_one_active_per_clinic" ON "agreement_version" ("clinicId") WHERE "isActive";
ALTER TABLE "agreement_acceptance" ADD CONSTRAINT "agreement_acceptance_required_check" CHECK (
  "agreedToTerms" AND "examinationConsent" AND length(btrim("signedName")) >= 3
  AND length(btrim("idempotencyKey")) > 0
  AND ("withdrawnAt" IS NULL OR "withdrawnAt" >= "acceptedAt")
  AND ("withdrawnAt" IS NOT NULL OR "withdrawalReason" IS NULL)
);
CREATE UNIQUE INDEX "agreement_acceptance_one_current_per_version" ON "agreement_acceptance" ("patientId", "agreementVersionId") WHERE "withdrawnAt" IS NULL;
CREATE FUNCTION onboarding_preserve_agreement_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD."publishedAt" IS NOT NULL AND
    ROW(NEW.id, NEW."clinicId", NEW.version, NEW.title, NEW.content, NEW."contentHash", NEW."publishedAt", NEW."createdAt")
    IS DISTINCT FROM ROW(OLD.id, OLD."clinicId", OLD.version, OLD.title, OLD.content, OLD."contentHash", OLD."publishedAt", OLD."createdAt") THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Published agreement content is immutable.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "agreement_version_preserve_published" BEFORE UPDATE ON "agreement_version"
FOR EACH ROW EXECUTE FUNCTION onboarding_preserve_agreement_version();
CREATE FUNCTION onboarding_validate_acceptance() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE publication timestamptz;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT "publishedAt" INTO publication FROM "agreement_version"
      WHERE id = NEW."agreementVersionId" AND "clinicId" = NEW."clinicId" AND "isActive" FOR SHARE;
    IF publication IS NULL OR NEW."acceptedAt" < publication THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Agreement version must be published and active before acceptance.';
    END IF;
  ELSE
    IF ROW(NEW.id, NEW."patientId", NEW."clinicId", NEW."agreementVersionId", NEW."idempotencyKey", NEW."signedName", NEW."agreedToTerms", NEW."examinationConsent", NEW."reminderConsent", NEW."acceptedAt")
      IS DISTINCT FROM ROW(OLD.id, OLD."patientId", OLD."clinicId", OLD."agreementVersionId", OLD."idempotencyKey", OLD."signedName", OLD."agreedToTerms", OLD."examinationConsent", OLD."reminderConsent", OLD."acceptedAt") THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Signed acceptance fields are immutable.';
    END IF;
    IF OLD."withdrawnAt" IS NOT NULL AND ROW(NEW."withdrawnAt", NEW."withdrawalReason") IS DISTINCT FROM ROW(OLD."withdrawnAt", OLD."withdrawalReason") THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Consent withdrawal cannot be rewritten.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER "agreement_acceptance_preserve_signature" BEFORE INSERT OR UPDATE ON "agreement_acceptance"
FOR EACH ROW EXECUTE FUNCTION onboarding_validate_acceptance();
ALTER TABLE "health_profile" ADD CONSTRAINT "health_profile_choices_check" CHECK (
  "version" > 0
  AND "allergies" IS NOT NULL AND array_position("allergies", NULL) IS NULL AND onboarding_unique_values("allergies")
  AND (NOT ('NONE' = ANY("allergies")) OR cardinality("allergies") = 1)
  AND "conditions" IS NOT NULL AND array_position("conditions", NULL) IS NULL AND onboarding_unique_values("conditions")
  AND (NOT ('NONE' = ANY("conditions")) OR cardinality("conditions") = 1)
  AND "skippedQuestions" IS NOT NULL AND array_position("skippedQuestions", NULL) IS NULL AND onboarding_unique_values("skippedQuestions")
);
ALTER TABLE "health_profile" ADD CONSTRAINT "health_profile_skips_check" CHECK (
  (NOT ('DOCTOR_CARE' = ANY("skippedQuestions")) OR NOT ("underDoctorCare" IS NOT NULL))
  AND (NOT ('SURGERY' = ANY("skippedQuestions")) OR NOT ("hadSurgery" IS NOT NULL))
  AND (NOT ('MEDICATION' = ANY("skippedQuestions")) OR NOT ("takesMedication" IS NOT NULL))
  AND (NOT ('ALLERGIES' = ANY("skippedQuestions")) OR NOT (cardinality("allergies") > 0))
  AND (NOT ('CONDITIONS' = ANY("skippedQuestions")) OR NOT (cardinality("conditions") > 0))
  AND (NOT ('SMOKING' = ANY("skippedQuestions")) OR NOT ("smokesOrVapes" IS NOT NULL))
  AND (NOT ('ALCOHOL' = ANY("skippedQuestions")) OR NOT ("alcoholFrequency" IS NOT NULL))
  AND (NOT ('PREGNANCY' = ANY("skippedQuestions")) OR NOT ("pregnantOrNursing" IS NOT NULL))
  AND (NOT ('LAST_VISIT' = ANY("skippedQuestions")) OR NOT ("lastDentalVisit" IS NOT NULL))
  AND (NOT ('BLEEDING_GUMS' = ANY("skippedQuestions")) OR NOT ("bleedingGums" IS NOT NULL))
  AND (NOT ('DENTAL_ANXIETY' = ANY("skippedQuestions")) OR NOT ("dentalAnxiety" IS NOT NULL))
);
ALTER TABLE "health_profile" ADD CONSTRAINT "health_profile_submission_check" CHECK (
  "submittedAt" IS NULL OR (
    (("underDoctorCare" IS NOT NULL) OR 'DOCTOR_CARE' = ANY("skippedQuestions"))
    AND (("hadSurgery" IS NOT NULL) OR 'SURGERY' = ANY("skippedQuestions"))
    AND (("takesMedication" IS NOT NULL) OR 'MEDICATION' = ANY("skippedQuestions"))
    AND ((cardinality("allergies") > 0) OR 'ALLERGIES' = ANY("skippedQuestions"))
    AND ((cardinality("conditions") > 0) OR 'CONDITIONS' = ANY("skippedQuestions"))
    AND (("smokesOrVapes" IS NOT NULL) OR 'SMOKING' = ANY("skippedQuestions"))
    AND (("alcoholFrequency" IS NOT NULL) OR 'ALCOHOL' = ANY("skippedQuestions"))
    AND (("pregnantOrNursing" IS NOT NULL) OR 'PREGNANCY' = ANY("skippedQuestions"))
    AND (("lastDentalVisit" IS NOT NULL) OR 'LAST_VISIT' = ANY("skippedQuestions"))
    AND (("bleedingGums" IS NOT NULL) OR 'BLEEDING_GUMS' = ANY("skippedQuestions"))
    AND (("dentalAnxiety" IS NOT NULL) OR 'DENTAL_ANXIETY' = ANY("skippedQuestions"))
  )
);
ALTER TABLE "emergency_contact" ADD CONSTRAINT "emergency_contact_nonempty_check" CHECK (
  length(btrim("name")) > 0 AND length(btrim("relationship")) > 0 AND length(btrim("phone")) > 0
);
COMMIT;
