import "server-only";
import { z } from "zod";
import { APIError } from "better-auth/api";
import { database } from "@/shared/server/database/client";
import { serverEnv } from "@/shared/server/env";
import { parseInput } from "@/shared/server/api-response";
import { demoOwner, digest, mailConfigured } from "./mail";
const resetRequestSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) }).strict();
const requestReset = async (input: unknown, headers: Headers) => {
  const { email } = parseInput(resetRequestSchema, input);
  if (!serverEnv.MODE_DEMO && !mailConfigured()) throw new APIError("SERVICE_UNAVAILABLE", { message: "Password reset is temporarily unavailable. Please try again later." });
  const now = Date.now(); const id = `reset-rate:${digest(email)}`;
  const limited = await database.$transaction(async (tx) => {
    const ip = (headers.get("x-forwarded-for")?.split(",")[0] ?? headers.get("x-real-ip") ?? "unknown").slice(0, 128);
    const bucket = `reset-ip:${digest(ip)}:${Math.floor(now / 900000)}`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${bucket}, 0))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
    const rate = await tx.verification.findUnique({ where: { id } });
    const hourly = `reset-hour:${digest(email)}:${Math.floor(now / 3600000)}`;
    const hourRate = await tx.verification.findUnique({ where: { id: hourly } });
    const ipRate = await tx.verification.findUnique({ where: { id: bucket } });
    if ((rate && rate.expiresAt.getTime() > now) || Number(hourRate?.value ?? 0) >= 3 || Number(ipRate?.value ?? 0) >= 10) return true;
    for (const [key, count, expiry] of [[id, 1, now + 60000], [hourly, Number(hourRate?.value ?? 0) + 1, now + 3600000], [bucket, Number(ipRate?.value ?? 0) + 1, now + 900000]] as const) await tx.verification.upsert({ where: { id: key }, create: { id: key, identifier: "reset-request-rate", value: String(count), expiresAt: new Date(expiry) }, update: { value: String(count), expiresAt: new Date(expiry) } });
    return false;
  });
  if (limited) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many reset requests. Wait before trying again." });
  const { auth } = await import("@/shared/server/auth");
  const owner = await demoOwner(headers);
  if (!serverEnv.MODE_DEMO || owner?.user.email === email) await auth.api.requestPasswordReset({ headers, request: new Request(new URL("/api/auth/request-password-reset", serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL), { headers, method: "POST" }), body: { email, redirectTo: new URL("/reset-password", serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL).toString() } });
  return { received: true, demo: serverEnv.MODE_DEMO };
};
const getDemoResetMessage = async (headers: Headers) => {
  const owner = await demoOwner(headers); if (!owner) return null;
  return database.authEmail.findFirst({ where: { userId: owner.user.id, binding: owner.binding, status: "DEMO", expiresAt: { gt: new Date() }, url: { not: null } }, orderBy: { createdAt: "desc" }, select: { url: true } });
};
export { requestReset, getDemoResetMessage };
