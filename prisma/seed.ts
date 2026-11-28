import { loadEnvironment } from "../scripts/load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { seedCore } from "./seed/seed-core";

const runSeed = async () => {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  assertDevelopmentMaintenanceTarget(env);
  const { database } = await import("../shared/server/database/client");
  try { console.info("Core seed completed:", await seedCore(database, env)); }
  finally { await database.$disconnect(); }
};

runSeed().catch(() => { console.error("Core seed failed. Check target, migrations, seed identity and SEED_DEMO_PASSWORD. No credentials or health payloads are logged."); process.exitCode = 1; });
