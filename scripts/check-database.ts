import { EnvironmentError } from "../shared/config/server-env";
import { loadEnvironment } from "./load-environment";

const checkDatabase = async () => {
  loadEnvironment();
  const { database } = await import("../shared/server/database/client");
  try {
    const result = await database.$transaction(async (transaction) => {
      await transaction.$executeRaw`SET TRANSACTION READ ONLY`;
      const ping = await transaction.$queryRaw<{ ok: number }[]>`SELECT 1::int AS ok`;
      const tables = await transaction.$queryRaw<{ count: number }[]>`SELECT COUNT(*)::int AS count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`;
      if (ping[0]?.ok !== 1) throw new Error("Unexpected database response.");
      return tables[0]?.count ?? 0;
    }, { maxWait: 5_000, timeout: 10_000 });
    console.info(`PostgreSQL connection OK. Read-only transaction completed; public tables: ${result}.`);
    console.info("No migration, schema change, seed, or data write performed.");
  } finally {
    await database.$disconnect();
  }
};

checkDatabase().catch((error: unknown) => {
  console.error(error instanceof EnvironmentError ? error.message : "Database check failed. Check reachability, credentials and TLS settings. Connection details are hidden.");
  process.exitCode = 1;
});
