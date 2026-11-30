import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const cleanupStorage = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { cleanupStoredObjects } = await import("../shared/server/storage/cleanup");
  const { database } = await import("../shared/server/database/client");
  try { console.info("Private object cleanup:", await cleanupStoredObjects()); }
  finally { await database.$disconnect(); }
};

cleanupStorage().catch(() => { console.error("Storage cleanup failed; object keys and credentials hidden."); process.exitCode = 1; });
