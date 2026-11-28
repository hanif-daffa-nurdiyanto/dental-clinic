import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const runCleanup = async () => {
  loadEnvironment();
  assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  try {
    const { cleanupDemoWorkspaces } = await import("../modules/demo/server/cleanup-workspaces");
    console.info("Demo cleanup:", await cleanupDemoWorkspaces());
  } finally { await database.$disconnect(); }
};

runCleanup().catch(() => { console.error("Demo cleanup failed; sensitive details are hidden."); process.exitCode = 1; });
