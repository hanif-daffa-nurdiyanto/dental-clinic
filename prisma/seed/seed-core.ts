import { seedPatientNotifications } from "../../modules/notifications/server";
import type { PrismaClient } from "../../shared/generated/prisma/client";
import { assertDevelopmentMaintenanceTarget } from "../../shared/config/database-maintenance";
import type { ServerEnv } from "../../shared/config/server-env";
import { seedClinicId } from "./seed-data";
import { seedIdentity } from "./seed-identity";
import { seedCatalog } from "./seed-catalog";
import { seedOnboarding } from "./seed-onboarding";
import { seedBookingsData } from "./seed-bookings";
import { seedTreatmentPlan } from "./seed-treatment-plan";
import { seedClinical } from "./seed-clinical";
import { seedRegistrationClinic } from "./seed-registration-clinic";

const seedCore = async (database: PrismaClient, env: ServerEnv) => {
  assertDevelopmentMaintenanceTarget(env);
  if (!env.SEED_DEMO_PASSWORD) throw new Error("SEED_DEMO_PASSWORD is required for core seeding; value is hidden.");
  const password = env.SEED_DEMO_PASSWORD;
  return database.$transaction(async (transaction) => {
    await transaction.$executeRaw`SELECT pg_advisory_xact_lock(90420261128::bigint)`;
    const clinic = await transaction.clinic.upsert({ where: { id: seedClinicId }, create: { id: seedClinicId, slug: "seed-toothtrackr-demo", name: "ToothTrackr Demo Clinic", timezone: "Asia/Manila", isDemoTemplate: true }, update: {} });
    if (clinic.slug !== "seed-toothtrackr-demo" || clinic.timezone !== "Asia/Manila") throw new Error("Seed clinic identity/timezone differs; no overwrite performed.");
    await seedIdentity(transaction, clinic.createdAt, password);
    await seedCatalog(transaction, clinic.createdAt);
    await seedOnboarding(transaction, clinic.createdAt);
    await seedBookingsData(transaction, clinic.createdAt);
    await seedClinical(transaction);
    await seedTreatmentPlan(transaction);
    for (const patient of await transaction.patient.findMany({ where: { clinicId: clinic.id } })) await seedPatientNotifications(transaction, { patientId: patient.id, clinicId: clinic.id });
    await seedRegistrationClinic(transaction);
    return { clinicId: clinic.id, anchor: clinic.createdAt.toISOString(), patients: 3, dentists: 2, services: 6, appointments: 6 };
  }, { maxWait: 5_000, timeout: 30_000 });
};

export { seedCore };
