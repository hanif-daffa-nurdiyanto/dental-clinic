import "server-only";
import { createHmac } from "node:crypto";
import { Prisma } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { serverEnv } from "@/shared/server/env";
const resetLifetime = 1800;
const mailConfigured = () => Boolean(serverEnv.RESEND_API_KEY && serverEnv.RESEND_FROM_EMAIL);
const digest = (value: string) => createHmac("sha256", serverEnv.BETTER_AUTH_SECRET!).update(value).digest("hex");
const demoOwner = async (headers: Headers) => {
  if (!serverEnv.MODE_DEMO) return null;
  const { auth } = await import("@/shared/server/auth"); const session = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
  const { readDemoEntryOwner } = await import("@/modules/demo/server/entry-service"); const entry = readDemoEntryOwner(headers);
  const id = session?.user.id ?? entry?.userId; if (!id) return null;
  const user = await database.user.findFirst({ where: { id, isDemo: true, portalClosedAt: null } }); if (!user) return null;
  const patient = await database.patient.findUnique({ where: { userId: user.id }, select: { clinicId: true, clinic: { select: { isDemoTemplate: true } } } });
  if (patient) {
    if (patient.clinic.isDemoTemplate) return null;
    const workspace = await database.demoWorkspace.findFirst({ where: { ownerUserId: user.id, clinicId: patient.clinicId, expiresAt: { gt: new Date() }, ...(session && { sessionId: session.session.id }) } });
    if (!workspace) return null;
  }
  return { user, binding: digest(session ? `reset-session:${session.session.id}` : `reset-entry:${entry!.userId}:${entry!.expires}`) };
};
const queueResetEmail = async (data: { user: { id: string; email: string }; url: string }, request?: Request) => {
  const user = await database.user.findUniqueOrThrow({ where: { id: data.user.id } }); if (user.portalClosedAt) return;
  const url = new URL(data.url); const base = new URL(serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL);
  if (url.origin !== base.origin || !url.pathname.startsWith("/api/auth/reset-password/")) throw new Error("Invalid auth email destination");
  if (serverEnv.MODE_DEMO || user.isDemo) {
    const owner = await demoOwner(request?.headers ?? new Headers()); if (!owner || owner.user.id !== user.id) return;
    await database.authEmail.create({ data: { userId: user.id, recipient: user.email, createdAt: new Date(), nextAttemptAt: new Date(), url: data.url, binding: owner.binding, status: "DEMO", expiresAt: new Date(Date.now() + resetLifetime * 1000) } }); return;
  }
  if (!mailConfigured()) throw new Error("Email adapter unavailable");
  await database.authEmail.create({ data: { userId: user.id, recipient: user.email, createdAt: new Date(), nextAttemptAt: new Date(), url: data.url, expiresAt: new Date(Date.now() + resetLifetime * 1000) } });
};
const dispatchAuthEmails = async (transport: typeof fetch = fetch, onlyIds?: string[]) => {
  if (!onlyIds) await database.verification.deleteMany({ where: { identifier: "reset-request-rate", expiresAt: { lte: new Date() } } });
  if (onlyIds?.length === 0) return { accepted: 0, failed: 0 };
  await database.authEmail.updateMany({ where: { ...(onlyIds && { id: { in: onlyIds } }), expiresAt: { lte: new Date() }, url: { not: null } }, data: { url: null, status: "EXPIRED" } });
  if (serverEnv.MODE_DEMO || !mailConfigured()) return { accepted: 0, failed: 0 };
  const now = new Date();
  const rows = await database.$transaction(async (tx) => {
    const filter = onlyIds ? Prisma.sql`AND e.id IN (${Prisma.join(onlyIds)})` : Prisma.empty;
    const ids = await tx.$queryRaw<{ id: string }[]>`SELECT e.id FROM auth_email e JOIN "user" u ON u.id=e."userId" WHERE e.status IN ('PENDING','FAILED') AND e.binding IS NULL AND e.attempts < 5 AND e."nextAttemptAt" <= ${now} AND e."expiresAt" > ${now} AND (e."leaseUntil" IS NULL OR e."leaseUntil" < ${now}) AND NOT u."isDemo" AND u."portalClosedAt" IS NULL ${filter} ORDER BY e."createdAt" LIMIT 5 FOR UPDATE OF e SKIP LOCKED`;
    await tx.authEmail.updateMany({ where: { id: { in: ids.map((row) => row.id) } }, data: { leaseUntil: new Date(Date.now() + 60000), attempts: { increment: 1 } } });
    return tx.authEmail.findMany({ where: { id: { in: ids.map((row) => row.id) } } });
  });
  let accepted = 0; let failed = 0;
  for (const row of rows) {
    if (!row.url) continue;
    try {
      const response = await transport("https://api.resend.com/emails", { method: "POST", redirect: "error", signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${serverEnv.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": `auth-reset/${row.id}` }, body: JSON.stringify({ from: serverEnv.RESEND_FROM_EMAIL, to: [row.recipient], subject: "Reset your ToothTrackr password", text: `A password reset was requested for your account.\n\nOpen this link to choose a new password (expires in 30 minutes):\n${row.url}\n\nIf you did not request this, ignore this email. No clinical information is included.` }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.id !== "string") {
        await database.authEmail.updateMany({ where: { id: row.id, attempts: row.attempts, leaseUntil: row.leaseUntil, status: { in: ["PENDING", "FAILED"] } }, data: { status: "FAILED", errorCode: `HTTP_${response.status}`, leaseUntil: null, nextAttemptAt: new Date(Date.now() + 60000 * row.attempts), ...((response.status >= 400 && response.status < 500 && response.status !== 429 && !(response.status === 409 && result?.name === "concurrent_idempotent_requests")) && { attempts: 5 }) } }); failed++; continue;
      }
      await database.authEmail.updateMany({ where: { id: row.id, attempts: row.attempts, leaseUntil: row.leaseUntil, status: { in: ["PENDING", "FAILED"] } }, data: { status: "ACCEPTED", providerId: result.id, url: null, leaseUntil: null, errorCode: null } }); accepted++;
    } catch { await database.authEmail.updateMany({ where: { id: row.id, attempts: row.attempts, leaseUntil: row.leaseUntil, status: { in: ["PENDING", "FAILED"] } }, data: { status: "FAILED", errorCode: "TRANSPORT_ERROR", leaseUntil: null, nextAttemptAt: new Date(Date.now() + 60000 * row.attempts) } }); failed++; }
  }
  return { accepted, failed };
};
const invalidateResetMessages = async (userId: string) => {
  await database.authEmail.updateMany({ where: { userId }, data: { url: null, status: "EXPIRED", leaseUntil: null } });
  await database.verification.deleteMany({ where: { value: userId, identifier: { startsWith: "reset-password:" } } });
};
export { queueResetEmail, dispatchAuthEmails, demoOwner, mailConfigured, digest, resetLifetime, invalidateResetMessages };
