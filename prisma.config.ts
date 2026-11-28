import { defineConfig } from "prisma/config";
import { parseServerEnv } from "./shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "./shared/config/database-maintenance";
import { loadEnvironment } from "./scripts/load-environment";

loadEnvironment();
const env = parseServerEnv(process.env);
const [command, subcommand] = process.argv.slice(2);
const writesDatabase = (command === "migrate" && ["dev", "reset", "deploy", "resolve"].includes(subcommand))
  || (command === "db" && ["push", "seed", "execute"].includes(subcommand));
if (writesDatabase) assertDevelopmentMaintenanceTarget(env);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env.DIRECT_URL ?? env.DATABASE_URL },
});
