-- CreateEnum
CREATE TYPE "ToothClinicalStatus" AS ENUM ('HEALTHY', 'FILLING', 'WATCH', 'CAVITY', 'CROWN', 'MISSING');

-- CreateEnum
CREATE TYPE "ClinicalPaymentStatus" AS ENUM ('PENDING', 'SETTLED', 'VOIDED');

-- CreateTable
CREATE TABLE "visit_summary" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" VARCHAR(4000) NOT NULL,
    "dentistNote" VARCHAR(4000) NOT NULL,
    "aftercare" JSONB NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "totalMinor" INTEGER NOT NULL,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "source" VARCHAR(200) NOT NULL,
    "consentSource" VARCHAR(200) NOT NULL,
    "consentVersion" VARCHAR(64) NOT NULL,
    "authorName" VARCHAR(200) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visit_summary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tooth_record" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "status" "ToothClinicalStatus" NOT NULL,
    "note" VARCHAR(2000),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tooth_record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tooth_history" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "toothRecordId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "status" "ToothClinicalStatus" NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "tooth_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_treatment" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "toothRecordId" TEXT,
    "title" TEXT NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unitPriceMinor" INTEGER NOT NULL,
    "amountMinor" INTEGER NOT NULL,

    CONSTRAINT "clinical_treatment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescription" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "instructions" VARCHAR(2000) NOT NULL,
    "issuedAt" TIMESTAMPTZ(3) NOT NULL,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "source" VARCHAR(200) NOT NULL,

    CONSTRAINT "prescription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_file" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" VARCHAR(64) NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL,
    "storageKey" TEXT,
    "byteSize" INTEGER,
    "checksum" VARCHAR(64),
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "source" VARCHAR(200) NOT NULL,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "medical_file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_payment" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "status" "ClinicalPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "amountMinor" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "method" VARCHAR(64) NOT NULL,
    "settledAt" TIMESTAMPTZ(3),
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "source" VARCHAR(200) NOT NULL,

    CONSTRAINT "clinical_payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_receipt" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "issuedAt" TIMESTAMPTZ(3) NOT NULL,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,
    "source" VARCHAR(200) NOT NULL,

    CONSTRAINT "clinical_receipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_audit" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "action" VARCHAR(64) NOT NULL,
    "actorSource" VARCHAR(200) NOT NULL,
    "recordedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "clinical_audit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "visit_summary_appointmentId_key" ON "visit_summary"("appointmentId");

-- CreateIndex
CREATE INDEX "visit_summary_clinicId_idx" ON "visit_summary"("clinicId");

-- CreateIndex
CREATE INDEX "visit_summary_patientId_occurredAt_idx" ON "visit_summary"("patientId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "visit_summary_id_patientId_clinicId_key" ON "visit_summary"("id", "patientId", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "visit_summary_appointmentId_patientId_clinicId_key" ON "visit_summary"("appointmentId", "patientId", "clinicId");

-- CreateIndex
CREATE INDEX "tooth_record_clinicId_idx" ON "tooth_record"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "tooth_record_patientId_number_key" ON "tooth_record"("patientId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "tooth_record_id_patientId_clinicId_key" ON "tooth_record"("id", "patientId", "clinicId");

-- CreateIndex
CREATE INDEX "tooth_history_clinicId_idx" ON "tooth_history"("clinicId");

-- CreateIndex
CREATE INDEX "tooth_history_toothRecordId_recordedAt_idx" ON "tooth_history"("toothRecordId", "recordedAt");

-- CreateIndex
CREATE INDEX "clinical_treatment_clinicId_idx" ON "clinical_treatment"("clinicId");

-- CreateIndex
CREATE INDEX "clinical_treatment_visitId_idx" ON "clinical_treatment"("visitId");

-- CreateIndex
CREATE INDEX "prescription_clinicId_idx" ON "prescription"("clinicId");

-- CreateIndex
CREATE INDEX "prescription_visitId_idx" ON "prescription"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "medical_file_storageKey_key" ON "medical_file"("storageKey");

-- CreateIndex
CREATE INDEX "medical_file_clinicId_idx" ON "medical_file"("clinicId");

-- CreateIndex
CREATE INDEX "medical_file_visitId_idx" ON "medical_file"("visitId");

-- CreateIndex
CREATE INDEX "clinical_payment_clinicId_idx" ON "clinical_payment"("clinicId");

-- CreateIndex
CREATE INDEX "clinical_payment_visitId_idx" ON "clinical_payment"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_payment_id_visitId_patientId_clinicId_key" ON "clinical_payment"("id", "visitId", "patientId", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_receipt_paymentId_key" ON "clinical_receipt"("paymentId");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_receipt_number_key" ON "clinical_receipt"("number");

-- CreateIndex
CREATE INDEX "clinical_receipt_clinicId_idx" ON "clinical_receipt"("clinicId");

-- CreateIndex
CREATE INDEX "clinical_receipt_visitId_idx" ON "clinical_receipt"("visitId");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_receipt_paymentId_visitId_patientId_clinicId_key" ON "clinical_receipt"("paymentId", "visitId", "patientId", "clinicId");

-- CreateIndex
CREATE INDEX "clinical_audit_clinicId_idx" ON "clinical_audit"("clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_audit_visitId_version_key" ON "clinical_audit"("visitId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_id_patientId_clinicId_key" ON "appointment"("id", "patientId", "clinicId");

-- AddForeignKey
ALTER TABLE "visit_summary" ADD CONSTRAINT "visit_summary_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visit_summary" ADD CONSTRAINT "visit_summary_appointmentId_patientId_clinicId_fkey" FOREIGN KEY ("appointmentId", "patientId", "clinicId") REFERENCES "appointment"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tooth_record" ADD CONSTRAINT "tooth_record_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tooth_history" ADD CONSTRAINT "tooth_history_toothRecordId_patientId_clinicId_fkey" FOREIGN KEY ("toothRecordId", "patientId", "clinicId") REFERENCES "tooth_record"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tooth_history" ADD CONSTRAINT "tooth_history_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_treatment" ADD CONSTRAINT "clinical_treatment_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_treatment" ADD CONSTRAINT "clinical_treatment_toothRecordId_patientId_clinicId_fkey" FOREIGN KEY ("toothRecordId", "patientId", "clinicId") REFERENCES "tooth_record"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescription" ADD CONSTRAINT "prescription_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_file" ADD CONSTRAINT "medical_file_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_payment" ADD CONSTRAINT "clinical_payment_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_receipt" ADD CONSTRAINT "clinical_receipt_paymentId_visitId_patientId_clinicId_fkey" FOREIGN KEY ("paymentId", "visitId", "patientId", "clinicId") REFERENCES "clinical_payment"("id", "visitId", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_receipt" ADD CONSTRAINT "clinical_receipt_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_audit" ADD CONSTRAINT "clinical_audit_visitId_patientId_clinicId_fkey" FOREIGN KEY ("visitId", "patientId", "clinicId") REFERENCES "visit_summary"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Domain constraints supplement the generated ownership foreign keys.
ALTER TABLE tooth_record ADD CONSTRAINT tooth_record_fdi_check CHECK (number / 10 BETWEEN 1 AND 4 AND number % 10 BETWEEN 1 AND 8);
ALTER TABLE visit_summary ADD CONSTRAINT visit_summary_values_check CHECK ("version" > 0 AND "totalMinor" >= 0 AND currency ~ '^[A-Z]{3}$' AND jsonb_typeof(aftercare) = 'array' AND length(btrim(source)) > 0 AND length(btrim("consentSource")) > 0 AND length(btrim("consentVersion")) > 0);
ALTER TABLE clinical_treatment ADD CONSTRAINT clinical_treatment_amount_check CHECK (quantity > 0 AND "unitPriceMinor" >= 0 AND "amountMinor"::bigint = quantity::bigint * "unitPriceMinor"::bigint);
ALTER TABLE clinical_payment ADD CONSTRAINT clinical_payment_values_check CHECK ("amountMinor" > 0 AND currency ~ '^[A-Z]{3}$' AND ((status = 'SETTLED' AND "settledAt" IS NOT NULL) OR (status <> 'SETTLED' AND "settledAt" IS NULL)));
ALTER TABLE clinical_receipt ADD CONSTRAINT clinical_receipt_values_check CHECK ("amountMinor" > 0 AND currency ~ '^[A-Z]{3}$' AND length(btrim(number)) > 0);
ALTER TABLE medical_file ADD CONSTRAINT medical_file_storage_check CHECK (("storageKey" IS NULL AND "byteSize" IS NULL AND checksum IS NULL) OR ("storageKey" IS NOT NULL AND length(btrim("storageKey")) > 0 AND "storageKey" !~ '(^/|(^|/)\.\.(/|$)|^[a-zA-Z]+://)' AND "byteSize" > 0 AND checksum ~ '^[0-9a-f]{64}$'));
ALTER TABLE clinical_audit ADD CONSTRAINT clinical_audit_version_check CHECK (version > 0 AND length(btrim("actorSource")) > 0);

CREATE FUNCTION clinical_validate_visit() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ids text[]; v_id text; v visit_summary%ROWTYPE;
BEGIN
  IF TG_TABLE_NAME = 'visit_summary' THEN
    ids := ARRAY[CASE WHEN TG_OP <> 'INSERT' THEN OLD.id END, CASE WHEN TG_OP <> 'DELETE' THEN NEW.id END];
  ELSE
    ids := ARRAY[CASE WHEN TG_OP <> 'INSERT' THEN OLD."visitId" END, CASE WHEN TG_OP <> 'DELETE' THEN NEW."visitId" END];
  END IF;
  FOREACH v_id IN ARRAY ids LOOP
    SELECT * INTO v FROM visit_summary WHERE id = v_id;
    IF NOT FOUND THEN CONTINUE; END IF;
    IF NOT EXISTS (SELECT 1 FROM appointment WHERE id = v."appointmentId" AND status = 'COMPLETED')
      OR (SELECT coalesce(sum("amountMinor"),0) FROM clinical_treatment WHERE "visitId" = v.id) <> v."totalMinor"
      OR (SELECT coalesce(sum("amountMinor"),0) FROM clinical_payment WHERE "visitId" = v.id AND status = 'SETTLED') > v."totalMinor"
      OR EXISTS (SELECT 1 FROM clinical_payment WHERE "visitId" = v.id AND currency <> v.currency)
      OR NOT EXISTS (SELECT 1 FROM clinical_audit WHERE "visitId" = v.id AND version = v.version)
      OR EXISTS (SELECT 1 FROM clinical_receipt r JOIN clinical_payment p ON p.id = r."paymentId" WHERE r."visitId" = v.id AND (p.status <> 'SETTLED' OR r."amountMinor" <> p."amountMinor" OR r.currency <> p.currency OR r."issuedAt" < p."settledAt")) THEN
      RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'Clinical visit, audit and financial totals must be consistent.';
    END IF;
  END LOOP;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER clinical_visit_consistency AFTER INSERT OR UPDATE OR DELETE ON visit_summary DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION clinical_validate_visit();
CREATE CONSTRAINT TRIGGER clinical_treatment_consistency AFTER INSERT OR UPDATE OR DELETE ON clinical_treatment DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION clinical_validate_visit();
CREATE CONSTRAINT TRIGGER clinical_payment_consistency AFTER INSERT OR UPDATE OR DELETE ON clinical_payment DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION clinical_validate_visit();
CREATE CONSTRAINT TRIGGER clinical_receipt_consistency AFTER INSERT OR UPDATE OR DELETE ON clinical_receipt DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION clinical_validate_visit();
CREATE CONSTRAINT TRIGGER clinical_audit_consistency AFTER INSERT OR UPDATE OR DELETE ON clinical_audit DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION clinical_validate_visit();
CREATE FUNCTION clinical_preserve_completed_appointment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status <> 'COMPLETED' AND EXISTS (SELECT 1 FROM visit_summary WHERE "appointmentId" = NEW.id) THEN
    RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'An appointment with a clinical summary must remain completed.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER clinical_appointment_status BEFORE UPDATE ON appointment FOR EACH ROW EXECUTE FUNCTION clinical_preserve_completed_appointment();
