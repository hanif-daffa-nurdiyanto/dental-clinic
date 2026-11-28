-- Custom PostgreSQL guarantees are part of this migration, not Prisma schema syntax.
BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- CreateEnum
CREATE TYPE "PriceType" AS ENUM ('FIXED', 'FROM', 'FREE', 'QUOTE');

-- CreateEnum
CREATE TYPE "AppointmentStatus" AS ENUM ('CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "AppointmentEventType" AS ENUM ('CREATED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "ScheduleExceptionType" AS ENUM ('BLOCKED', 'AVAILABLE');

-- AlterTable
ALTER TABLE "clinic" ADD COLUMN     "cancellationNoticeMinutes" INTEGER NOT NULL DEFAULT 1440;

-- CreateTable
CREATE TABLE "dentist" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dentist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "iconKey" TEXT,
    "durationMinutes" INTEGER NOT NULL,
    "bufferBeforeMinutes" INTEGER NOT NULL DEFAULT 0,
    "bufferAfterMinutes" INTEGER NOT NULL DEFAULT 0,
    "priceType" "PriceType" NOT NULL DEFAULT 'FIXED',
    "priceMinor" INTEGER,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'PHP',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dentist_service" (
    "clinicId" TEXT NOT NULL,
    "dentistId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dentist_service_pkey" PRIMARY KEY ("clinicId","dentistId","serviceId")
);

-- CreateTable
CREATE TABLE "availability_rule" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "dentistId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "availability_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schedule_exception" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "dentistId" TEXT,
    "type" "ScheduleExceptionType" NOT NULL DEFAULT 'BLOCKED',
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "reason" VARCHAR(1000),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "schedule_exception_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "dentistId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "idempotencyKey" VARCHAR(128) NOT NULL,
    "requestHash" VARCHAR(64) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'CONFIRMED',
    "anyAvailableDentist" BOOLEAN NOT NULL DEFAULT false,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "blockedStartsAt" TIMESTAMPTZ(3) NOT NULL,
    "blockedEndsAt" TIMESTAMPTZ(3) NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "bufferBeforeMinutes" INTEGER NOT NULL DEFAULT 0,
    "bufferAfterMinutes" INTEGER NOT NULL DEFAULT 0,
    "serviceName" TEXT NOT NULL,
    "priceType" "PriceType" NOT NULL,
    "estimatedCostMinor" INTEGER,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'PHP',
    "notes" VARCHAR(2000),
    "emailReminder" BOOLEAN NOT NULL DEFAULT true,
    "smsReminder" BOOLEAN NOT NULL DEFAULT true,
    "cancelledAt" TIMESTAMPTZ(3),
    "cancellationReason" VARCHAR(1000),
    "completedAt" TIMESTAMPTZ(3),
    "noShowAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_event" (
    "id" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "actorUserId" TEXT,
    "version" INTEGER NOT NULL,
    "type" "AppointmentEventType" NOT NULL,
    "fromStatus" "AppointmentStatus",
    "toStatus" "AppointmentStatus" NOT NULL,
    "previousData" JSONB,
    "nextData" JSONB,
    "reason" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dentist_clinicId_isActive_idx" ON "dentist"("clinicId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "dentist_id_clinicId_key" ON "dentist"("id", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "dentist_clinicId_slug_key" ON "dentist"("clinicId", "slug");

-- CreateIndex
CREATE INDEX "service_clinicId_isActive_idx" ON "service"("clinicId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "service_id_clinicId_key" ON "service"("id", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "service_clinicId_slug_key" ON "service"("clinicId", "slug");

-- CreateIndex
CREATE INDEX "dentist_service_serviceId_clinicId_idx" ON "dentist_service"("serviceId", "clinicId");

-- CreateIndex
CREATE INDEX "availability_rule_clinicId_dentistId_dayOfWeek_isActive_idx" ON "availability_rule"("clinicId", "dentistId", "dayOfWeek", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "availability_rule_clinicId_dentistId_dayOfWeek_startMinute__key" ON "availability_rule"("clinicId", "dentistId", "dayOfWeek", "startMinute", "endMinute");

-- CreateIndex
CREATE INDEX "schedule_exception_clinicId_startsAt_endsAt_idx" ON "schedule_exception"("clinicId", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "schedule_exception_dentistId_startsAt_endsAt_idx" ON "schedule_exception"("dentistId", "startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_reference_key" ON "appointment"("reference");

-- CreateIndex
CREATE INDEX "appointment_clinicId_status_startsAt_idx" ON "appointment"("clinicId", "status", "startsAt");

-- CreateIndex
CREATE INDEX "appointment_patientId_startsAt_idx" ON "appointment"("patientId", "startsAt");

-- CreateIndex
CREATE INDEX "appointment_dentistId_startsAt_endsAt_idx" ON "appointment"("dentistId", "startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_id_clinicId_key" ON "appointment"("id", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_patientId_idempotencyKey_key" ON "appointment"("patientId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "appointment_event_clinicId_createdAt_idx" ON "appointment_event"("clinicId", "createdAt");

-- CreateIndex
CREATE INDEX "appointment_event_actorUserId_idx" ON "appointment_event"("actorUserId");

-- CreateIndex
CREATE UNIQUE INDEX "appointment_event_appointmentId_version_key" ON "appointment_event"("appointmentId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "patient_id_clinicId_key" ON "patient"("id", "clinicId");

-- AddForeignKey
ALTER TABLE "dentist" ADD CONSTRAINT "dentist_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service" ADD CONSTRAINT "service_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dentist_service" ADD CONSTRAINT "dentist_service_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES "dentist"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dentist_service" ADD CONSTRAINT "dentist_service_serviceId_clinicId_fkey" FOREIGN KEY ("serviceId", "clinicId") REFERENCES "service"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "availability_rule" ADD CONSTRAINT "availability_rule_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES "dentist"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_exception" ADD CONSTRAINT "schedule_exception_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schedule_exception" ADD CONSTRAINT "schedule_exception_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES "dentist"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_clinicId_fkey" FOREIGN KEY ("clinicId") REFERENCES "clinic"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_dentistId_clinicId_fkey" FOREIGN KEY ("dentistId", "clinicId") REFERENCES "dentist"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_serviceId_clinicId_fkey" FOREIGN KEY ("serviceId", "clinicId") REFERENCES "service"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_clinicId_dentistId_serviceId_fkey" FOREIGN KEY ("clinicId", "dentistId", "serviceId") REFERENCES "dentist_service"("clinicId", "dentistId", "serviceId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_event" ADD CONSTRAINT "appointment_event_appointmentId_clinicId_fkey" FOREIGN KEY ("appointmentId", "clinicId") REFERENCES "appointment"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_event" ADD CONSTRAINT "appointment_event_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Local recurring availability is expressed in minutes in the clinic timezone.
ALTER TABLE "availability_rule" ADD CONSTRAINT "availability_rule_bounds_check" CHECK (
  "dayOfWeek" BETWEEN 0 AND 6 AND "startMinute" >= 0 AND "endMinute" <= 1440
  AND "startMinute" < "endMinute" AND "slotIntervalMinutes" BETWEEN 1 AND 1440
);
ALTER TABLE "clinic" ADD CONSTRAINT "clinic_cancellation_notice_check" CHECK ("cancellationNoticeMinutes" >= 0);
ALTER TABLE "schedule_exception" ADD CONSTRAINT "schedule_exception_bounds_check" CHECK (
  "startsAt" < "endsAt" AND ("dentistId" IS NOT NULL OR "type" = 'BLOCKED')
);
ALTER TABLE "service" ADD CONSTRAINT "service_duration_buffer_check" CHECK (
  "durationMinutes" > 0 AND "bufferBeforeMinutes" >= 0 AND "bufferAfterMinutes" >= 0
);
ALTER TABLE "service" ADD CONSTRAINT "service_price_check" CHECK (
  "currency" ~ '^[A-Z]{3}$' AND (
    ("priceType" IN ('FIXED', 'FROM') AND "priceMinor" IS NOT NULL AND "priceMinor" >= 0)
    OR ("priceType" = 'FREE' AND "priceMinor" IS NOT NULL AND "priceMinor" = 0)
    OR ("priceType" = 'QUOTE' AND "priceMinor" IS NULL)
  )
);
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_snapshot_check" CHECK (
  "durationMinutes" > 0 AND "bufferBeforeMinutes" >= 0 AND "bufferAfterMinutes" >= 0
  AND "endsAt" = "startsAt" + "durationMinutes" * INTERVAL '1 minute'
  AND "blockedStartsAt" = "startsAt" - "bufferBeforeMinutes" * INTERVAL '1 minute'
  AND "blockedEndsAt" = "endsAt" + "bufferAfterMinutes" * INTERVAL '1 minute'
  AND "version" >= 1 AND length(btrim("idempotencyKey")) > 0 AND "requestHash" ~ '^[0-9a-f]{64}$'
);
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_price_check" CHECK (
  "currency" ~ '^[A-Z]{3}$' AND (
    ("priceType" IN ('FIXED', 'FROM') AND "estimatedCostMinor" IS NOT NULL AND "estimatedCostMinor" >= 0)
    OR ("priceType" = 'FREE' AND "estimatedCostMinor" IS NOT NULL AND "estimatedCostMinor" = 0)
    OR ("priceType" = 'QUOTE' AND "estimatedCostMinor" IS NULL)
  )
);
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_status_timestamps_check" CHECK (
  ("status" = 'CONFIRMED' AND "cancelledAt" IS NULL AND "completedAt" IS NULL AND "noShowAt" IS NULL)
  OR ("status" = 'CANCELLED' AND "cancelledAt" IS NOT NULL AND "completedAt" IS NULL AND "noShowAt" IS NULL)
  OR ("status" = 'COMPLETED' AND "completedAt" IS NOT NULL AND "cancelledAt" IS NULL AND "noShowAt" IS NULL)
  OR ("status" = 'NO_SHOW' AND "noShowAt" IS NOT NULL AND "cancelledAt" IS NULL AND "completedAt" IS NULL)
);
ALTER TABLE "appointment_event" ADD CONSTRAINT "appointment_event_transition_check" CHECK (
  ("type" = 'CREATED' AND "version" = 1 AND "fromStatus" IS NULL AND "toStatus" = 'CONFIRMED')
  OR ("type" = 'RESCHEDULED' AND "version" > 1 AND "fromStatus" IS NOT NULL AND "fromStatus" = 'CONFIRMED' AND "toStatus" = 'CONFIRMED')
  OR ("type" = 'CANCELLED' AND "version" > 1 AND "fromStatus" IS NOT NULL AND "fromStatus" = 'CONFIRMED' AND "toStatus" = 'CANCELLED')
  OR ("type" = 'COMPLETED' AND "version" > 1 AND "fromStatus" IS NOT NULL AND "fromStatus" = 'CONFIRMED' AND "toStatus" = 'COMPLETED')
  OR ("type" = 'NO_SHOW' AND "version" > 1 AND "fromStatus" IS NOT NULL AND "fromStatus" = 'CONFIRMED' AND "toStatus" = 'NO_SHOW')
);

-- Half-open buffered intervals allow consecutive visits but prohibit overlapping
-- resource reservations, including concurrent inserts with different start times.
-- Only cancellation releases the reserved interval; completed/no-show history remains.
ALTER TABLE "appointment" ADD CONSTRAINT "appointment_dentist_no_overlap"
  EXCLUDE USING gist (
    "clinicId" WITH =,
    "dentistId" WITH =,
    tstzrange("blockedStartsAt", "blockedEndsAt", '[)') WITH &&
  ) WHERE ("status" <> 'CANCELLED')
  DEFERRABLE INITIALLY IMMEDIATE;
COMMIT;
