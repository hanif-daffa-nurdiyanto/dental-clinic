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

const databaseGlobal = globalThis as typeof globalThis & { dentalDatabase?: PrismaClient };
const cachedDatabase = databaseGlobal.dentalDatabase;
// A running dev server can retain a client generated before new models existed.
const supportsGeneratedModels = cachedDatabase && Object.values(Prisma.ModelName).every((name) => `${name[0].toLowerCase()}${name.slice(1)}` in cachedDatabase);
const database = supportsGeneratedModels ? cachedDatabase : createDatabaseClient();
if (serverEnv.NODE_ENV === "development") databaseGlobal.dentalDatabase = database;

export { database };
