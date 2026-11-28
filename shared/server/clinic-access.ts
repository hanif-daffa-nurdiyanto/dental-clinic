import "server-only";
import { database } from "./database/client";
import { serverEnv } from "./env";
import { AuthorizationError } from "./authorization-error";

type AccessPrincipal = { userId: string; sessionId: string };

// Resolve from a validated server session, never from a submitted workspace ID.
const requireClinicAccess = async (principal: AccessPrincipal, clinicId: string) => {
  const [user, clinic] = await Promise.all([
    database.user.findUnique({ where: { id: principal.userId }, select: { isDemo: true } }),
    database.clinic.findUnique({ where: { id: clinicId }, include: { demoWorkspace: true } }),
  ]);
  if (!user || !clinic?.isActive || clinic.isDemoTemplate) throw new AuthorizationError(403, "CLINIC_ACCESS_DENIED");
  const workspace = clinic.demoWorkspace;
  if (!workspace && !user.isDemo) return null;
  if (!serverEnv.MODE_DEMO || !user.isDemo || !workspace || workspace.ownerUserId !== principal.userId
    || workspace.sessionId !== principal.sessionId || workspace.expiresAt <= new Date()) {
    throw new AuthorizationError(403, "DEMO_WORKSPACE_UNAVAILABLE");
  }
  return workspace.id;
};

export { requireClinicAccess };
export type { AccessPrincipal };
