import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const check = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env)); process.env.MODE_DEMO = "true";
  const { database } = await import("../shared/server/database/client"); const { auth } = await import("../shared/server/auth"); const { serverEnv } = await import("../shared/server/env");
  const { prepareDemoEntry } = await import("../modules/demo/server/entry-service"); const { requestReset, getDemoResetMessage } = await import("../modules/auth/password-reset/service"); const { dispatchAuthEmails } = await import("../modules/auth/password-reset/mail");
  const origin = new URL(serverEnv.APP_URL).origin; const users: string[] = [];
  try {
    const first = await prepareDemoEntry(new Headers({ Origin: origin }), "login"); const second = await prepareDemoEntry(new Headers({ Origin: origin }), "login"); assert.equal(first.data.active, false); assert.equal(second.data.active, false); if (first.data.active || second.data.active) throw new Error("Expected private entry");
    for (const email of [first.data.credentials.email, second.data.credentials.email]) users.push((await database.user.findUniqueOrThrow({ where: { email } })).id);
    const headers = new Headers({ Origin: origin, Cookie: first.cookie!.split(";")[0], "x-forwarded-for": `synthetic-${randomUUID()}` });
    await requestReset({ email: first.data.credentials.email }, headers);
    const message = await getDemoResetMessage(headers); assert.ok(message?.url);
    assert.equal(await getDemoResetMessage(new Headers()), null); assert.equal(await getDemoResetMessage(new Headers({ Cookie: second.cookie!.split(";")[0] })), null);
    const ownMail = await database.authEmail.findFirstOrThrow({ where: { userId: users[0] } });
    let sends = 0; await dispatchAuthEmails(async () => { sends++; throw new Error("No demo sending"); }, [ownMail.id]); assert.equal(sends, 0);
    const token = new URL(message!.url!).pathname.split("/").at(-1)!;
    const reset = await auth.handler(new Request(`${origin}/api/auth/reset-password`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ token, newPassword: `Demo!${randomUUID()}` }) })); assert.equal(reset.status, 200); assert.equal(await getDemoResetMessage(headers), null);
    console.info("Passed: native reset URL in private cookie-bound demo outbox, no foreign/anonymous access, zero provider calls, reset succeeds and consumed link disappears.");
  } finally { for (const id of users) { await database.verification.deleteMany({ where: { value: id, identifier: { startsWith: "reset-password:" } } }); await database.user.deleteMany({ where: { id } }); } await database.$disconnect(); }
};
void check().catch(() => { console.error("Demo reset check failed; tokens hidden."); process.exitCode = 1; });
