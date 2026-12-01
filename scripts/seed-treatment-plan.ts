import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const runSeed = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client"); const { seedTreatmentPlan } = await import("../prisma/seed/seed-treatment-plan");
  try { await database.$transaction(async (tx) => { await tx.$executeRaw`SELECT pg_advisory_xact_lock(90420261128::bigint)`; await seedTreatmentPlan(tx); }); console.info("Synthetic template plan seeded; existing items preserved."); }
  finally { await database.$disconnect(); }
};
void runSeed().catch(() => { console.error("Treatment plan seed failed; payloads hidden."); process.exitCode = 1; });
