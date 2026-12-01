import "server-only";
import { createHash } from "node:crypto";
import { Prisma } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { auth } from "@/shared/server/auth";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { serverEnv } from "@/shared/server/env";
import { closeInput, exportInput, privacyRequestSchema } from "../contracts";
import { exportSnapshot } from "./export-snapshot";

class PrivacyError extends Error {
  constructor(readonly status: 403 | 404 | 409 | 410 | 413 | 429, readonly code: string, message: string) { super(message); }
}
type Scope = Awaited<ReturnType<typeof requirePortalPatient>>;
const audit = (tx: Prisma.TransactionClient, scope: Scope, action: string, requestId?: string) => tx.privacyAudit.create({ data: { patientId: scope.patientId, clinicId: scope.clinicId, actorUserId: scope.userId, action, requestId } });
const assertActive = async (tx: Prisma.TransactionClient, scope: Scope) => {
  const patient = await tx.patient.findFirst({ where: { id: scope.patientId, clinicId: scope.clinicId, userId: scope.userId, isActive: true, onboardingStatus: "COMPLETED", clinic: { isActive: true, isDemoTemplate: false }, user: { portalClosedAt: null } } });
  if (!patient) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
};
const canonicalJson = (value: unknown): string => {
  const sort = (node: unknown): unknown => Array.isArray(node) ? node.map(sort) : node !== null && typeof node === "object" ? Object.fromEntries(Object.entries(node).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, sort(item)])) : node;
  return JSON.stringify(sort(JSON.parse(JSON.stringify(value))));
};
const dto = (row: { id: string; kind: string; status: string; createdAt: Date; expiresAt: Date | null }) => {
  const expired = row.kind === "EXPORT" && row.expiresAt !== null && row.expiresAt <= new Date();
  return privacyRequestSchema.parse({ id: row.id, kind: row.kind, status: expired ? "EXPIRED" : row.status, createdAt: row.createdAt.toISOString(), expiresAt: row.expiresAt?.toISOString() ?? null, downloadUrl: row.kind === "EXPORT" && row.status === "READY" && !expired ? `/api/privacy/exports/${row.id}` : null });
};
const reauthenticate = async (scope: Scope, password: string, headers: Headers) => {
  const verified = await database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await assertActive(tx, scope);
    const failures = await tx.privacyAudit.count({ where: { patientId: scope.patientId, action: "REAUTH_FAILED", createdAt: { gt: new Date(Date.now() - 15 * 60_000) } } });
    if (failures >= 5) throw new PrivacyError(429, "REAUTH_LIMIT", "Too many verification attempts. Try again in 15 minutes.");
    try { const result = await auth.api.verifyPassword({ headers, body: { password } }); if (result.status) return true; }
    catch (error) { if (!(error && typeof error === "object" && "statusCode" in error && [400, 401, 403].includes(Number(error.statusCode)))) throw error; }
    await audit(tx, scope, "REAUTH_FAILED"); return false;
  }, { timeout: 15_000 });
  if (!verified) throw new PrivacyError(403, "REAUTH_FAILED", "Could not verify your current password. Try again or sign in again.");
};
const getPrivacyStatus = async (headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  await database.privacyRequest.updateMany({ where: { patientId: scope.patientId, clinicId: scope.clinicId, kind: "EXPORT", expiresAt: { lte: new Date() }, payload: { not: Prisma.DbNull } }, data: { payload: Prisma.DbNull, status: "EXPIRED" } });
  const rows = await database.privacyRequest.findMany({ where: { patientId: scope.patientId, clinicId: scope.clinicId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 10, select: { id: true, kind: true, status: true, createdAt: true, expiresAt: true } });
  const user = await database.user.findUniqueOrThrow({ where: { id: scope.userId }, select: { isDemo: true } });
  const canVerifyPassword = await database.account.count({ where: { userId: scope.userId, providerId: "credential", password: { not: null } } }) > 0;
  return { canVerifyPassword, canCloseDemo: serverEnv.MODE_DEMO && user.isDemo && Boolean(scope.workspaceId), requests: rows.map(dto) };
};
const requestExport = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(exportInput, input); const scope = await requirePortalPatient(headers);
  await reauthenticate(scope, parsed.password, headers);
  const generate = () => database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await assertActive(tx, scope);
    const where = { patientId: scope.patientId, clinicId: scope.clinicId };
    const previous = await tx.privacyRequest.findUnique({ where: { patientId_requestKey: { patientId: scope.patientId, requestKey: parsed.requestKey } } });
    if (previous) { if (previous.kind !== "EXPORT") throw new PrivacyError(409, "REQUEST_CONFLICT", "This request key was already used."); return dto(previous); }
    if (await tx.privacyRequest.count({ where: { ...where, kind: "EXPORT", createdAt: { gt: new Date(Date.now() - 86_400_000) } } }) >= 3) throw new PrivacyError(429, "EXPORT_LIMIT", "Up to three exports can be requested in 24 hours.");
    const snapshot = await exportSnapshot(tx, scope);
    if (!snapshot) throw new PrivacyError(413, "EXPORT_TOO_LARGE", "This record requires a clinic-assisted export. No partial export was created.");
    const text = canonicalJson(snapshot); const byteSize = Buffer.byteLength(text);
    if (byteSize > 2 * 1024 * 1024) throw new PrivacyError(413, "EXPORT_TOO_LARGE", "This record requires a clinic-assisted export. No partial export was created.");
    const row = await tx.privacyRequest.create({ data: { ...where, kind: "EXPORT", status: "READY", requestKey: parsed.requestKey, payload: JSON.parse(text), byteSize, checksum: createHash("sha256").update(text).digest("hex"), expiresAt: new Date(Date.now() + 86_400_000) } });
    await audit(tx, scope, "EXPORT_CREATED", row.id); return dto(row);
  }, { isolationLevel: "RepeatableRead", timeout: 15_000 });
  try { return await generate(); } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) return generate();
    throw error;
  }
};
const downloadExport = async (id: string, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`; await assertActive(tx, scope);
    const row = await tx.privacyRequest.findFirst({ where: { id, patientId: scope.patientId, clinicId: scope.clinicId, kind: "EXPORT" } });
    if (!row) throw new PrivacyError(404, "EXPORT_NOT_FOUND", "Export not found.");
    if (!row.expiresAt || row.expiresAt <= new Date() || row.status !== "READY") throw new PrivacyError(410, "EXPORT_EXPIRED", "This export expired. Request a new copy.");
    const text = canonicalJson(row.payload);
    if (!row.payload || Buffer.byteLength(text) !== row.byteSize || createHash("sha256").update(text).digest("hex") !== row.checksum) throw new PrivacyError(404, "EXPORT_NOT_FOUND", "Export not found.");
    await audit(tx, scope, "EXPORT_DOWNLOADED", row.id); return text;
  });
};
const closeAccount = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(closeInput, input); const scope = await requirePortalPatient(headers);
  const user = await database.user.findUniqueOrThrow({ where: { id: scope.userId } });
  if (!serverEnv.MODE_DEMO || !user.isDemo || !scope.workspaceId) throw new PrivacyError(409, "RETENTION_POLICY_REQUIRED", "Live account closure is unavailable until the clinic approves its retention policy. Your account has not changed.");
  await reauthenticate(scope, parsed.password, headers);
  await database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`; await assertActive(tx, scope);
    const workspace = await tx.demoWorkspace.findFirst({ where: { id: scope.workspaceId!, ownerUserId: scope.userId, sessionId: scope.sessionId, clinicId: scope.clinicId, expiresAt: { gt: new Date() } } });
    if (!workspace) throw new AuthorizationError(403, "DEMO_WORKSPACE_UNAVAILABLE");
    const previous = await tx.privacyRequest.findUnique({ where: { patientId_requestKey: { patientId: scope.patientId, requestKey: parsed.requestKey } } });
    if (previous) throw new PrivacyError(409, "REQUEST_CONFLICT", "This request key was already used.");
    const row = await tx.privacyRequest.create({ data: { patientId: scope.patientId, clinicId: scope.clinicId, kind: "CLOSE", status: "CLOSED_DEMO", requestKey: parsed.requestKey } });
    await tx.user.update({ where: { id: scope.userId }, data: { portalClosedAt: new Date() } });
    await tx.patient.update({ where: { id: scope.patientId }, data: { isActive: false } });
    await tx.privacyRequest.updateMany({ where: { patientId: scope.patientId, kind: "EXPORT" }, data: { payload: Prisma.DbNull, status: "EXPIRED", expiresAt: new Date() } });
    await tx.demoEmailMessage.deleteMany({ where: { userId: scope.userId } });
    await audit(tx, scope, "ACCOUNT_CLOSED_DEMO", row.id);
    await tx.session.deleteMany({ where: { userId: scope.userId } });
  });
  return { closed: true as const };
};
export { getPrivacyStatus, requestExport, downloadExport, closeAccount, PrivacyError };
