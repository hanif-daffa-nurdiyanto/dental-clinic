import "server-only";
import { database } from "@/shared/server/database/client";
import { deleteWorkspaceData } from "./delete-workspace";
import { demoWorkspaceLifetimeMs } from "@/shared/config/demo";

// Internal maintenance service only; do not expose this as a public route.
const cleanupDemoWorkspaces = async (limit = 25) => {
  const now = new Date();
  const candidates = await database.demoWorkspace.findMany({
    where: { OR: [{ expiresAt: { lte: now } }, { sessionId: null }, { session: { expiresAt: { lte: now } } }] },
    orderBy: { expiresAt: "asc" }, take: Math.max(1, Math.min(100, Math.floor(limit))),
    select: { id: true, ownerUserId: true },
  });
  let removed = 0;
  for (const candidate of candidates) {
    const deleted = await database.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${candidate.ownerUserId}, 0))`;
      const workspace = await tx.demoWorkspace.findUnique({ where: { id: candidate.id }, include: { session: true, owner: true } });
      if (!workspace || (workspace.expiresAt > new Date() && workspace.session && workspace.session.expiresAt > new Date())) return false;
      if (!workspace.owner.isDemo) throw new Error("Refusing to clean a non-demo principal.");
      await deleteWorkspaceData(tx, workspace);
      await tx.session.deleteMany({ where: { userId: workspace.ownerUserId } });
      await tx.user.delete({ where: { id: workspace.ownerUserId } });
      return true;
    }, { maxWait: 5_000, timeout: 30_000 });
    if (deleted) removed += 1;
  }
  const pending = await database.user.findMany({ where: {
    isDemo: true, createdAt: { lte: new Date(now.getTime() - demoWorkspaceLifetimeMs) }, demoWorkspace: null, patient: null, onboardingDraft: null,
    sessions: { none: { expiresAt: { gt: now } } },
  }, select: { id: true }, take: Math.max(1, Math.min(100, Math.floor(limit))) });
  let pendingRemoved = 0;
  for (const user of pending) {
    pendingRemoved += await database.user.deleteMany({ where: { id: user.id, isDemo: true, demoWorkspace: null, patient: null, onboardingDraft: null, sessions: { none: { expiresAt: { gt: new Date() } } } } }).then((result) => result.count);
  }
  const expiredRates = await database.verification.findMany({ where: { identifier: "demo-entry-rate", expiresAt: { lte: now } }, select: { id: true }, take: 100 });
  await database.verification.deleteMany({ where: { id: { in: expiredRates.map((row) => row.id) }, identifier: "demo-entry-rate", expiresAt: { lte: now } } });
  return { removed, pendingRemoved, scanned: candidates.length };
};

export { cleanupDemoWorkspaces };
