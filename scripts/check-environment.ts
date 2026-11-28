import { EnvironmentError, parseServerEnv } from "../shared/config/server-env";
import { loadEnvironment } from "./load-environment";

try {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  console.info(`Environment valid. Database target: ${env.DATABASE_TARGET}.`);
  console.info(`Maintenance: ${env.DB_MAINTENANCE_ENABLED ? "requested; target verification still required" : "disabled"}.`);
  console.info(`Auth secret: ${env.BETTER_AUTH_SECRET ? "configured" : "not configured (authentication requires it)"}.`);
} catch (error) {
  console.error(error instanceof EnvironmentError ? error.message : "Environment check failed. Check env file syntax; values are hidden.");
  process.exitCode = 1;
}
