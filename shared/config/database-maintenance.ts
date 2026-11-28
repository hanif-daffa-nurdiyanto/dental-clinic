import type { ServerEnv } from "./server-env";

// Only for development migrations/seeding, never for normal patient mutations.
const assertDevelopmentMaintenanceTarget = (env: ServerEnv) => {
  const safeTarget = ["development", "test", "demo"].includes(env.DATABASE_TARGET);
  if (env.NODE_ENV === "production" || !safeTarget || !env.DB_MAINTENANCE_ENABLED || !env.DB_EXPECTED_DATABASE) {
    throw new Error("Database maintenance blocked. Set an explicit non-production target, enable maintenance, and confirm DB_EXPECTED_DATABASE.");
  }
  const targets = [env.DATABASE_URL, env.DIRECT_URL].filter((url): url is string => Boolean(url));
  if (targets.some((url) => decodeURIComponent(new URL(url).pathname.slice(1)) !== env.DB_EXPECTED_DATABASE)) {
    throw new Error("Database maintenance blocked. Database name does not match DB_EXPECTED_DATABASE; connection details are hidden.");
  }
};

export { assertDevelopmentMaintenanceTarget };
