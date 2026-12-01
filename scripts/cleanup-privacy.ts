import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const cleanup = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client"); const { Prisma } = await import("../shared/generated/prisma/client");
  try { const result = await database.privacyRequest.updateMany({ where: { kind: "EXPORT", expiresAt: { lte: new Date() }, payload: { not: Prisma.DbNull } }, data: { payload: Prisma.DbNull, status: "EXPIRED" } }); console.info(`Expired export payloads removed: ${result.count}`); }
  finally { await database.$disconnect(); }
};
void cleanup().catch(() => { console.error("Privacy cleanup failed; payloads hidden."); process.exitCode = 1; });
