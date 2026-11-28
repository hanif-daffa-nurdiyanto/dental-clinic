import "server-only";
import { database } from "@/shared/server/database/client";
import { deleteWorkspaceData } from "./delete-workspace";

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
  return { removed, scanned: candidates.length };
};

export { cleanupDemoWorkspaces };
