import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { seedPexelsAssets } from "./lib/seed-pexels-assets";
const run = async () => {
  loadEnvironment(); const env = parseServerEnv(process.env); assertDevelopmentMaintenanceTarget(env);
  const args = process.argv.slice(2); if (args.some((arg) => !["--offline", "--refresh"].includes(arg))) throw new Error("Use --offline or --refresh.");
  console.info("Demo asset seed:", await seedPexelsAssets({ apiKey: env.PEXELS_API_KEY, offline: args.includes("--offline"), refresh: args.includes("--refresh") }));
};
void run().catch(() => { console.error("Asset seed failed. Check local manifest/lock and configuration; credentials are hidden."); process.exitCode = 1; });
