import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../../generated/prisma/client";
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

const databaseGlobal = globalThis as typeof globalThis & { dentalDatabase?: PrismaClient; dentalDatabaseSignature?: string };
// Public generated scalar-field enums also change when fields are added to existing models.
const generated = Prisma as unknown as Record<string, Record<string, string>>;
const signature = JSON.stringify(Object.values(Prisma.ModelName).map((name) => [name, Object.keys(generated[`${name}ScalarFieldEnum`] ?? {})]));
const cachedDatabase = databaseGlobal.dentalDatabase;
const database = cachedDatabase && databaseGlobal.dentalDatabaseSignature === signature ? cachedDatabase : createDatabaseClient();
if (serverEnv.NODE_ENV === "development") { databaseGlobal.dentalDatabase = database; databaseGlobal.dentalDatabaseSignature = signature; }

export { database };
