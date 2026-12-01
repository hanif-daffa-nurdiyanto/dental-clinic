-- CreateTable
CREATE TABLE "treatment_plan_item" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicId" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "position" INTEGER NOT NULL,
    "appointmentId" TEXT,
    "isSynthetic" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "treatment_plan_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "treatment_plan_item_clinicId_idx" ON "treatment_plan_item"("clinicId");

-- CreateIndex
CREATE INDEX "treatment_plan_item_appointmentId_patientId_clinicId_idx" ON "treatment_plan_item"("appointmentId", "patientId", "clinicId");

-- CreateIndex
CREATE UNIQUE INDEX "treatment_plan_item_patientId_position_key" ON "treatment_plan_item"("patientId", "position");

-- AddForeignKey
ALTER TABLE "treatment_plan_item" ADD CONSTRAINT "treatment_plan_item_patientId_clinicId_fkey" FOREIGN KEY ("patientId", "clinicId") REFERENCES "patient"("id", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_plan_item" ADD CONSTRAINT "treatment_plan_item_appointmentId_patientId_clinicId_fkey" FOREIGN KEY ("appointmentId", "patientId", "clinicId") REFERENCES "appointment"("id", "patientId", "clinicId") ON DELETE RESTRICT ON UPDATE CASCADE;


ALTER TABLE treatment_plan_item ADD CONSTRAINT treatment_plan_position CHECK (position >= 0);
