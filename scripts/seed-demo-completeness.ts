import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const run = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env)); const { database } = await import("../shared/server/database/client");
  try {
    await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(90420261128::bigint)`;
      const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: "seed-core-clinic" } }); if (!clinic.isDemoTemplate) throw new Error("Template scope required");
      await tx.medicalFile.updateMany({ where: { clinicId: clinic.id, isSynthetic: true, storageKey: null, source: "synthetic-clinical-seed:v1" }, data: { mimeType: "image/png", source: "synthetic-demo-file:v1", label: "Synthetic file placeholder — not a patient image or X-ray" } });
    }); console.info("Template synthetic downloads prepared; existing visits/receipts preserved.");
  } finally { await database.$disconnect(); }
};
void run().catch(() => { console.error("Demo completeness seed failed; payloads hidden."); process.exitCode = 1; });
