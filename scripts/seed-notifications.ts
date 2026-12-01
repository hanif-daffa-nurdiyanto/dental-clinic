import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const runSeed = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { seedPatientNotifications } = await import("../modules/notifications/server/seed-notifications");
  try {
    await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(90420261128::bigint)`;
      for (const patient of await tx.patient.findMany({ where: { clinic: { isDemoTemplate: true } } })) await seedPatientNotifications(tx, { patientId: patient.id, clinicId: patient.clinicId });
    }, { timeout: 15_000 });
    console.info("Synthetic template notifications seeded; existing read status preserved.");
  } finally { await database.$disconnect(); }
};
void runSeed().catch(() => { console.error("Notification seed failed; patient payloads hidden."); process.exitCode = 1; });
