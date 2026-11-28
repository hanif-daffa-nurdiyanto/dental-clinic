import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { serverEnv } from "../env";

const createDatabaseClient = () => new PrismaClient({
  adapter: new PrismaPg({
    connectionString: serverEnv.DATABASE_URL,
    max: serverEnv.DATABASE_POOL_MAX,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
    statement_timeout: 10_000,
  }),
  errorFormat: "minimal",
  log: [],
});

const databaseGlobal = globalThis as typeof globalThis & { dentalDatabase?: PrismaClient };
const database = databaseGlobal.dentalDatabase ?? createDatabaseClient();
if (serverEnv.NODE_ENV === "development") databaseGlobal.dentalDatabase = database;

export { database };
