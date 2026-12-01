import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { database } from "@/shared/server/database/client";
import { auth } from "@/shared/server/auth";
import { serverEnv } from "@/shared/server/env";
import { requireAuthEnv } from "@/shared/config/server-env";
import { AuthorizationError, requireSession } from "@/shared/server/session";
import { demoWorkspaceLifetimeMs } from "@/shared/config/demo";
import type { DemoKind, DemoEntry } from "../contracts";
import { createDemoWorkspace, DemoWorkspaceError } from "./workspace-service";

const cookieName = (kind: DemoKind) => `dental_demo_${kind}`;
const digest = (value: string) => createHmac("sha256", requireAuthEnv(serverEnv).secret).update(value).digest("base64url");
const passwordFor = (userId: string) => `Demo8!${digest(`demo-password-v1:${userId}`)}`;
const signedEntry = (userId: string, kind: DemoKind, expires: number) => {
  const payload = Buffer.from(JSON.stringify({ userId, kind, expires })).toString("base64url");
  return `${payload}.${digest(`demo-cookie-v1:${payload}`)}`;
};
const readEntry = (headers: Headers, kind: DemoKind): { userId: string; expires: number } | null => {
  try {
    const value = headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${cookieName(kind)}=`))?.slice(cookieName(kind).length + 1);
    if (!value || value.length > 1024) return null;
    const [payload, signature, extra] = value.split(".");
    if (!payload || !signature || extra) return null;
    const expected = digest(`demo-cookie-v1:${payload}`);
    if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as Record<string, unknown>;
    if (data.kind !== kind || typeof data.userId !== "string" || typeof data.expires !== "number" || data.expires <= Date.now()) return null;
    return { userId: data.userId, expires: data.expires };
  } catch { return null; }
};
const assertDemoRequest = (headers: Headers) => {
  if (!serverEnv.MODE_DEMO) throw new AuthorizationError(403, "DEMO_DISABLED");
  const origins = [serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin);
  if (!origins.includes(headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
};

const prepareDemoEntry = async (headers: Headers, kind: DemoKind): Promise<{ data: DemoEntry; cookie?: string }> => {
  assertDemoRequest(headers);
  // Never replace an existing normal or demo authentication session on page load.
  if (await auth.api.getSession({ headers, query: { disableCookieCache: true } })) return { data: { active: true, kind } };
  const previous = readEntry(headers, kind);
  const now = new Date();
  const result = await database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(90420261129::bigint)`;
    const bucket = `demo-entry-rate:${Math.floor(now.getTime() / 60_000)}`;
    const rate = await tx.verification.findUnique({ where: { id: bucket } });
    const count = Number(rate?.value ?? "0");
    if (count >= 120) throw new DemoWorkspaceError("DEMO_ENTRY_RATE_LIMIT", 429);
    await tx.verification.upsert({ where: { id: bucket }, create: { id: bucket, identifier: "demo-entry-rate", value: "1", expiresAt: new Date(now.getTime() + 120_000) }, update: { value: String(count + 1) } });
    if (previous) {
      const user = await tx.user.findUnique({ where: { id: previous.userId }, include: { demoWorkspace: true, accounts: { where: { providerId: "credential" } } } });
      if (user?.isDemo && !user.demoWorkspace && user.email === `demo-${kind}-${user.id}@example.invalid` && user.accounts.length === 1) return { user, expires: previous.expires };
    }
    if (await tx.user.count({ where: { isDemo: true } }) >= 500) throw new DemoWorkspaceError("DEMO_CAPACITY_REACHED", 429);
    const userId = randomUUID();
    const email = `demo-${kind}-${userId}@example.invalid`;
    const user = await tx.user.create({ data: { id: userId, name: kind === "register" ? "Alex Demo" : "Andrea Reyes", email, emailVerified: true, isDemo: true,
      accounts: { create: { id: randomUUID(), providerId: "credential", accountId: userId, password: await hashPassword(passwordFor(userId)) } },
    } });
    return { user, expires: now.getTime() + demoWorkspaceLifetimeMs };
  }, { maxWait: 5_000, timeout: 10_000 });
  const registration = kind === "register";
  return {
    data: { active: false, kind, credentials: { email: result.user.email, password: passwordFor(result.user.id) }, account: {
      firstName: registration ? "Alex" : "Andrea", lastName: registration ? "Demo" : "Reyes", dateOfBirth: registration ? "1990-01-01" : "1994-03-14", mobile: registration ? "+63 900 000 0001" : "+63 917 555 0142", email: result.user.email,
    } },
    cookie: `${cookieName(kind)}=${signedEntry(result.user.id, kind, result.expires)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(0, Math.floor((result.expires - Date.now()) / 1000))}${serverEnv.NODE_ENV === "production" ? "; Secure" : ""}`,
  };
};

const activateDemoEntry = async (headers: Headers, kind: DemoKind) => {
  assertDemoRequest(headers);
  const session = await requireSession(headers);
  const user = await database.user.findUniqueOrThrow({ where: { id: session.user.id } });
  if (!user.isDemo) return { workspaceId: null };
  const entry = readEntry(headers, kind);
  if (!entry || entry.userId !== user.id) throw new AuthorizationError(403, "DEMO_ENTRY_MISMATCH");
  return createDemoWorkspace(headers, false, kind === "register" ? "REGISTRATION" : "PORTAL");
};

const readDemoEntryOwner = (headers: Headers) => readEntry(headers, "login") ?? readEntry(headers, "register");
export { prepareDemoEntry, activateDemoEntry, readDemoEntryOwner };
