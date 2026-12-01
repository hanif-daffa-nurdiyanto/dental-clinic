import "server-only";
import { applyDataPreset, type DataPreset } from "./apply-data-preset";
import { seedPatientNotifications } from "@/modules/notifications/server";
import { database } from "@/shared/server/database/client";
import { serverEnv } from "@/shared/server/env";
import { requireSession, AuthorizationError } from "@/shared/server/session";
import { demoResetCooldownMs, demoWorkspaceLifetimeMs } from "@/shared/config/demo";
import { cloneTemplate } from "./clone-template";
import { deleteWorkspaceData } from "./delete-workspace";

class DemoWorkspaceError extends Error {
  constructor(readonly code: string, readonly status: 409 | 429) { super(code === "DEMO_PORTAL_PRESET_REQUIRED" ? "Use the complete preset for the registration demo." : "The demo workspace cannot be changed yet."); }
}
const workspaceDto = (workspace: { id: string; expiresAt: Date }) => ({ workspaceId: workspace.id, expiresAt: workspace.expiresAt.toISOString() });

// M08 will provision a new isDemo principal/session, then call this service.
// Normal users, template accounts, and a second session for the same demo user are denied.
const createDemoWorkspace = async (requestHeaders: Headers, reset = false, scenario: "PORTAL" | "REGISTRATION" = "PORTAL", preset?: DataPreset) => {
  if (!serverEnv.MODE_DEMO) throw new AuthorizationError(403, "DEMO_DISABLED");
  const session = await requireSession(requestHeaders);
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${session.user.id}, 0))`;
    const user = await tx.user.findUniqueOrThrow({ where: { id: session.user.id } });
    const activeSession = await tx.session.findUnique({ where: { id: session.session.id } });
    const now = new Date();
    if (!user.isDemo || !activeSession || activeSession.userId !== user.id || activeSession.expiresAt <= now) throw new AuthorizationError(403, "DEMO_PRINCIPAL_REQUIRED");
    const existing = await tx.demoWorkspace.findUnique({ where: { ownerUserId: user.id } });
    if (existing) {
      if (existing.sessionId !== activeSession.id || existing.expiresAt <= now) throw new AuthorizationError(403, "DEMO_WORKSPACE_UNAVAILABLE");
      if (!reset) return workspaceDto(existing);
      if (existing.lastResetAt && now.getTime() - existing.lastResetAt.getTime() < demoResetCooldownMs) throw new DemoWorkspaceError("DEMO_RESET_RATE_LIMIT", 429);
      await deleteWorkspaceData(tx, existing);
    } else {
      if (reset) throw new DemoWorkspaceError("DEMO_WORKSPACE_REQUIRED", 409);
      if (await tx.patient.findUnique({ where: { userId: user.id } }) || await tx.onboardingDraft.findUnique({ where: { userId: user.id } })) throw new AuthorizationError(403, "DEMO_PRINCIPAL_REQUIRED");
    }
    const selectedScenario = existing?.scenario ?? scenario;
    const selectedPreset = preset ?? (existing?.dataPreset as DataPreset | undefined) ?? "complete";
    if (selectedScenario === "REGISTRATION" && selectedPreset !== "complete") throw new DemoWorkspaceError("DEMO_PORTAL_PRESET_REQUIRED", 409);
    const { clinicId, patientId } = await cloneTemplate(tx, user.id, now, selectedScenario);
    await applyDataPreset(tx, { clinicId, patientId }, selectedPreset);
    const workspace = await tx.demoWorkspace.create({ data: {
      ownerUserId: user.id, sessionId: activeSession.id, clinicId, scenario: selectedScenario, dataPreset: selectedPreset,
      expiresAt: existing?.expiresAt ?? new Date(Math.min(now.getTime() + demoWorkspaceLifetimeMs, activeSession.expiresAt.getTime())),
      lastResetAt: reset ? now : null,
    } });
    await seedPatientNotifications(tx, { clinicId, patientId });
    return workspaceDto(workspace);
  }, { maxWait: 5_000, timeout: 30_000 });
};

const resetDemoWorkspace = (requestHeaders: Headers, preset?: DataPreset) => createDemoWorkspace(requestHeaders, true, "PORTAL", preset);

export { createDemoWorkspace, resetDemoWorkspace, DemoWorkspaceError };
