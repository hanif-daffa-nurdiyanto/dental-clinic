import { z } from "zod";

const isPostgresUrl = (value: string) => {
  try {
    const url = new URL(value);
    return ["postgres:", "postgresql:"].includes(url.protocol) && url.hostname.length > 0 && decodeURIComponent(url.pathname.slice(1)).length > 0;
  } catch {
    return false;
  }
};

const postgresUrl = z.string().min(1).refine(isPostgresUrl);
const booleanFlag = z.string().trim().toLowerCase().pipe(z.enum(["true", "false"])).transform((value) => value === "true");
const httpUrl = z.string().url().refine((value) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
});
const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: postgresUrl,
  DIRECT_URL: postgresUrl.optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  DATABASE_TARGET: z.enum(["unclassified", "development", "test", "demo", "production"]).default("unclassified"),
  DB_MAINTENANCE_ENABLED: booleanFlag.default(false),
  DB_EXPECTED_DATABASE: z.string().min(1).optional(),
  MODE_DEMO: booleanFlag.default(false),
  APP_URL: httpUrl.default("http://localhost:3000"),
  BETTER_AUTH_URL: httpUrl.optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  RESEND_FROM_EMAIL: z.string().min(1).optional(),
  GOOGLE_CLIENT_ID: z.string().trim().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().trim().min(1).optional(),
  PEXELS_API_KEY: z.string().min(1).optional(),
  SEED_DEMO_PASSWORD: z.string().min(12).max(128).optional(),
  STORAGE_DRIVER: z.enum(["filesystem", "s3"]).optional(),
  STORAGE_LOCAL_PATH: z.string().min(1).default(".data/private"),
  S3_ENDPOINT: httpUrl.optional(),
  S3_BUCKET: z.string().min(1).optional(),
  S3_ACCESS_KEY_ID: z.string().min(1).optional(),
  S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  S3_REGION: z.string().min(1).optional(),
  S3_FORCE_PATH_STYLE: booleanFlag.default(true),
  REGISTRATION_CLINIC_ID: z.string().min(1).optional(),
});

class EnvironmentError extends Error {
  constructor(fields: string[]) {
    super(`Invalid server environment: ${fields.join(", ")}. Check variable names and formats; values are hidden.`);
    this.name = "EnvironmentError";
  }
}

const parseServerEnv = (source: Record<string, string | undefined>) => {
  const normalized = Object.fromEntries(Object.entries(source).map(([key, value]) => [key, key !== "DATABASE_URL" && value === "" ? undefined : value]));
  const result = serverEnvSchema.safeParse(normalized);
  if (!result.success) throw new EnvironmentError([...new Set(result.error.issues.map((issue) => issue.path.join(".")))]);
  return result.data;
};

type ServerEnv = ReturnType<typeof parseServerEnv>;

const requireAuthEnv = (env: ServerEnv) => {
  if (!env.BETTER_AUTH_SECRET) throw new EnvironmentError(["BETTER_AUTH_SECRET"]);
  return { secret: env.BETTER_AUTH_SECRET, baseURL: env.BETTER_AUTH_URL ?? env.APP_URL };
};

export { parseServerEnv, requireAuthEnv, EnvironmentError };
export type { ServerEnv };
