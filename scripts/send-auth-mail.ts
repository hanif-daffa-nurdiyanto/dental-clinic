import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const run = async () => { loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env)); const { database } = await import("../shared/server/database/client"); try { const { dispatchAuthEmails } = await import("../modules/auth/password-reset/mail"); console.info("Auth email batch:", await dispatchAuthEmails()); } finally { await database.$disconnect(); } };
void run().catch(() => { console.error("Auth email batch failed; recipients and tokens hidden."); process.exitCode = 1; });
