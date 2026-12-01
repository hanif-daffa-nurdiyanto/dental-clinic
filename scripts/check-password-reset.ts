import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const check = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  process.env.MODE_DEMO = "false"; process.env.RESEND_API_KEY = "synthetic-test-key"; process.env.RESEND_FROM_EMAIL = "Test <sender@example.invalid>";
  const { auth } = await import("../shared/server/auth"); const { database } = await import("../shared/server/database/client"); const { serverEnv } = await import("../shared/server/env");
  const { requestReset } = await import("../modules/auth/password-reset/service"); const { dispatchAuthEmails } = await import("../modules/auth/password-reset/mail");
  const origin = new URL(serverEnv.APP_URL).origin; const email = `m13-${randomUUID()}@example.invalid`; const password = `Before!${randomUUID()}`; let userId: string | undefined; let phase = "setup";
  const headers = new Headers({ Origin: origin, "x-forwarded-for": `synthetic-${randomUUID()}` });
  const post = (path: string, body: unknown, cookies?: string) => auth.handler(new Request(`${origin}/api/auth/${path}`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...(cookies && { Cookie: cookies }) }, body: JSON.stringify(body) }));
  try {
    const signed = await post("sign-up/email", { email, name: "Synthetic reset tester", password }); assert.equal(signed.status, 200); userId = (await database.user.findUniqueOrThrow({ where: { email } })).id;
    phase = "generic request, queue and throttle";
    const result = await requestReset({ email }, headers); const missing = await requestReset({ email: `missing-${randomUUID()}@example.invalid` }, headers); assert.deepEqual(result, missing);
    await assert.rejects(requestReset({ email }, headers)); assert.equal((await post("request-password-reset", { email })).status, 404);
    const mail = await database.authEmail.findFirstOrThrow({ where: { userId } }); assert.equal(mail.status, "PENDING"); assert.ok(mail.url); const token = new URL(mail.url!).pathname.split("/").at(-1)!;
    phase = "provider failure and retry";
    const failed = await dispatchAuthEmails(async () => new Response("{}", { status: 503 }), [mail.id]); assert.equal(failed.failed, 1); assert.equal((await database.authEmail.findUniqueOrThrow({ where: { id: mail.id } })).status, "FAILED");
    await database.authEmail.update({ where: { id: mail.id }, data: { nextAttemptAt: new Date(0) } });
    let calls = 0; const transport: typeof fetch = async (_url, options) => { calls++; assert.equal((options?.headers as Record<string, string>)["Idempotency-Key"], `auth-reset/${mail.id}`); assert.ok(String(options?.body).includes("Reset")); return Response.json({ id: "synthetic-provider-message" }); };
    assert.equal((await dispatchAuthEmails(transport, [mail.id])).accepted, 1); await dispatchAuthEmails(transport, [mail.id]); assert.equal(calls, 1); assert.equal((await database.authEmail.findUniqueOrThrow({ where: { id: mail.id } })).url, null);
    phase = "native token reset and session revocation";
    assert.equal((await post("reset-password", { token, newPassword: "weak" })).status, 400);
    const next = `After!${randomUUID()}`; assert.equal((await post("reset-password", { token, newPassword: next })).status, 200); assert.equal(await database.session.count({ where: { userId } }), 0); assert.equal((await post("reset-password", { token, newPassword: next })).status, 400);
    assert.equal((await post("sign-in/email", { email, password })).status, 401); assert.equal((await post("sign-in/email", { email, password: next })).status, 200);
    phase = "expiry";
    await auth.api.requestPasswordReset({ headers, body: { email, redirectTo: `${origin}/reset-password` } }); const expired = await database.authEmail.findFirstOrThrow({ where: { userId, status: "PENDING" }, orderBy: { createdAt: "desc" } }); const expiredToken = new URL(expired.url!).pathname.split("/").at(-1)!;
    await database.verification.updateMany({ where: { identifier: `reset-password:${expiredToken}` }, data: { expiresAt: new Date(0) } }); assert.equal((await post("reset-password", { token: expiredToken, newPassword: next })).status, 400);
    phase = "Google-only password setup";
    await database.account.deleteMany({ where: { userId, providerId: "credential" } });
    await auth.api.requestPasswordReset({ headers, body: { email, redirectTo: `${origin}/reset-password` } });
    const setup = await database.authEmail.findFirstOrThrow({ where: { userId, status: "PENDING" }, orderBy: { createdAt: "desc" } });
    const setupToken = new URL(setup.url!).pathname.split("/").at(-1)!;
    assert.equal((await post("reset-password", { token: setupToken, newPassword: next })).status, 200);
    assert.ok((await database.account.findFirstOrThrow({ where: { userId, providerId: "credential" } })).password);
    console.info("Passed: generic request/no account enumeration, queue/throttle/native bypass disabled, provider failure/retry/idempotency, password policy, one-use/expired tokens, old password denied and sessions revoked. No live email sent.");
  } catch (error) { console.error(`Password reset failed at ${phase} (${error instanceof Error ? error.name : "error"}); tokens/recipients hidden.`); process.exitCode = 1; }
  finally { if (userId) { await database.verification.deleteMany({ where: { value: userId, identifier: { startsWith: "reset-password:" } } }); await database.session.deleteMany({ where: { userId } }); await database.user.deleteMany({ where: { id: userId } }); } await database.$disconnect(); }
};
void check().catch(() => { console.error("Reset checks setup/cleanup failed; secrets hidden."); process.exitCode = 1; });
