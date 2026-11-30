import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { seedClinical } from "../prisma/seed/seed-clinical";

const runClinicalSeed = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  try {
    await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(90420261128::bigint)`;
      await seedClinical(tx);
    }, { timeout: 30_000 });
    console.info("Synthetic clinical seed completed. Existing records preserved; no real files or prescriptions issued.");
  } finally { await database.$disconnect(); }
};

runClinicalSeed().catch(() => { console.error("Clinical seed failed. Apply migrations and core seed first; patient data and credentials are hidden."); process.exitCode = 1; });
