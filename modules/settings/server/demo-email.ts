import "server-only";
import { APIError } from "better-auth/api";
import { database } from "@/shared/server/database/client";
import { serverEnv } from "@/shared/server/env";

const requireDemoEmailScope = async (headers: Headers) => {
  const { requirePortalPatient } = await import("@/shared/server/session");
  const scope = await requirePortalPatient(headers);
  const user = await database.user.findUniqueOrThrow({ where: { id: scope.userId } });
  if (!serverEnv.MODE_DEMO || !user.isDemo || !scope.workspaceId) throw new APIError("SERVICE_UNAVAILABLE", { message: "Email verification delivery is not configured. Your email has not changed." });
  return { scope, user };
};
const captureDemoEmail = async (data: { user: { id: string; email: string }; url: string }, request: Request | undefined, stage: "current-email" | "new-email") => {
  const { scope, user } = await requireDemoEmailScope(request?.headers ?? new Headers());
  if (data.user.id !== scope.userId || !data.user.email.endsWith(".invalid")) throw new APIError("BAD_REQUEST", { message: "Demo verification uses synthetic .invalid addresses only." });
  const url = new URL(data.url); const base = new URL(serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL);
  if (url.origin !== base.origin || url.pathname !== "/api/auth/verify-email") throw new APIError("BAD_REQUEST", { message: "Invalid verification destination." });
  await database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    const patient = await tx.patient.findFirst({ where: { id: scope.patientId, clinicId: scope.clinicId, userId: scope.userId } });
    if (!patient) throw new APIError("FORBIDDEN", { message: "Demo workspace changed." });
    await tx.demoEmailMessage.deleteMany({ where: { userId: scope.userId, stage } });
    await tx.demoEmailMessage.create({ data: { patientId: scope.patientId, clinicId: scope.clinicId, userId: scope.userId, sessionId: scope.sessionId, accountEmail: user.email, recipient: data.user.email, stage, url: data.url, expiresAt: new Date(Date.now() + 15 * 60_000) } });
  });
};
const getDemoEmail = async (headers: Headers) => {
  const { scope, user } = await requireDemoEmailScope(headers);
  const rows = await database.demoEmailMessage.findMany({ where: { userId: scope.userId, sessionId: scope.sessionId, patientId: scope.patientId, clinicId: scope.clinicId, accountEmail: user.email, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: 1, select: { stage: true, recipient: true, url: true } });
  return rows[0] ?? null;
};
const authorizeDemoVerification = async (headers: Headers, token: unknown) => {
  const { scope, user } = await requireDemoEmailScope(headers);
  const messages = await database.demoEmailMessage.findMany({ where: { userId: scope.userId, sessionId: scope.sessionId, patientId: scope.patientId, clinicId: scope.clinicId, accountEmail: user.email, expiresAt: { gt: new Date() } }, select: { url: true } });
  if (typeof token !== "string" || !messages.some((message) => new URL(message.url).searchParams.get("token") === token)) throw new APIError("FORBIDDEN", { message: "This verification is unavailable in the current demo session." });
};

export { captureDemoEmail, requireDemoEmailScope, getDemoEmail, authorizeDemoVerification };
