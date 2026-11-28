import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { demoTemplateClinicId } from "../shared/config/demo";

const checkDemo = async () => {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  assertDevelopmentMaintenanceTarget(env);
  assert.equal(env.MODE_DEMO, true, "Enable MODE_DEMO for this guarded development check.");
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { requirePatient, AuthorizationError } = await import("../shared/server/session");
  const { requireClinicAccess } = await import("../shared/server/clinic-access");
  const { createDemoWorkspace, resetDemoWorkspace, DemoWorkspaceError, getDemoAppointment } = await import("../modules/demo/server");
  const { cleanupDemoWorkspaces } = await import("../modules/demo/server/cleanup-workspaces");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { getMe } = await import("../modules/auth/server/get-me");
  const { POST: resetRoute } = await import("../app/api/demo/reset/route");
  const { saveOnboardingDraft } = await import("../modules/onboarding/server/draft-service");
  const users: string[] = [];
  const password = `Demo!${randomUUID()}`;
  const origin = new URL(env.APP_URL).origin;
  const request = (endpoint: string, body: unknown) => auth.handler(new Request(`${env.APP_URL}/api/auth/${endpoint}`, { method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) }));
  const cookieHeaders = (response: Response) => new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") });
  const provision = async (isDemo: boolean) => {
    const email = `m07-${randomUUID()}@example.invalid`;
    const response = await request("sign-up/email", { name: "M07 synthetic visitor", email, password });
    assert.equal(response.status, 200);
    const user = await database.user.findUniqueOrThrow({ where: { email } });
    users.push(user.id);
    if (isDemo) await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
    return { id: user.id, email, headers: cookieHeaders(response) };
  };
  const templateFingerprint = async () => {
    const data = await database.clinic.findUniqueOrThrow({
      where: { id: demoTemplateClinicId }, include: {
        patients: { orderBy: { id: "asc" }, include: { healthProfile: true, emergencyContact: true, agreementAcceptances: { orderBy: { id: "asc" } } } },
        dentists: { orderBy: { id: "asc" } }, services: { orderBy: { id: "asc" } },
        appointments: { orderBy: { id: "asc" }, include: { events: { orderBy: { id: "asc" } } } },
      }
    });
    return createHash("sha256").update(JSON.stringify(data)).digest("hex");
  };
  try {
    const before = await templateFingerprint();
    const a = await provision(true);
    const b = await provision(true);
    const normal = await provision(false);
    const [first, duplicate] = await Promise.all([createDemoWorkspace(a.headers), createDemoWorkspace(a.headers)]);
    assert.deepEqual(first, duplicate, "Concurrent provisioning should reuse one workspace.");
    const second = await createDemoWorkspace(b.headers);
    assert.notEqual(first.workspaceId, second.workspaceId);
    const scopeA = await requirePatient(a.headers);
    const scopeB = await requirePatient(b.headers);
    assert.notEqual(scopeA.clinicId, scopeB.clinicId);
    assert.notEqual(scopeA.patientId, scopeB.patientId);
    assert.equal(scopeA.workspaceId, first.workspaceId);
    assert.equal((await getMe(a.headers)).workspaceId, first.workspaceId);
    assert.equal(await database.appointment.count({ where: { clinicId: scopeA.clinicId } }), 6);
    const appointmentA = await database.appointment.findFirstOrThrow({ where: { clinicId: scopeA.clinicId } });
    const appointmentB = await database.appointment.findFirstOrThrow({ where: { clinicId: scopeB.clinicId } });
    assert.equal((await getDemoAppointment(appointmentA.id, a.headers))?.id, appointmentA.id);
    assert.equal(await getDemoAppointment(appointmentA.id, b.headers), null);
    assert.equal(await getDemoAppointment(appointmentB.id, a.headers), null);
    await assert.rejects(() => requireClinicAccess({ userId: a.id, sessionId: scopeA.sessionId }, scopeB.clinicId), AuthorizationError);
    await assert.rejects(() => requireClinicAccess({ userId: a.id, sessionId: scopeA.sessionId }, demoTemplateClinicId), AuthorizationError);
    await assert.rejects(() => createDemoWorkspace(normal.headers), AuthorizationError);
    await assert.rejects(() => saveOnboardingDraft({ clinicId: demoTemplateClinicId, expectedVersion: null, stage: "ACCOUNT", accountData: {}, healthData: {} }, a.headers), AuthorizationError);
    await assert.rejects(() => database.demoWorkspace.update({ where: { id: first.workspaceId }, data: { sessionId: scopeB.sessionId } }));
    const otherLogin = await request("sign-in/email", { email: a.email, password });
    assert.equal(otherLogin.status, 200);
    await assert.rejects(() => requirePatient(cookieHeaders(otherLogin)), AuthorizationError);
    await assert.rejects(() => createDemoWorkspace(cookieHeaders(otherLogin)), AuthorizationError);

    // Prove a mutation in A leaves B and the shared template untouched.
    await database.appointment.update({ where: { id: appointmentA.id }, data: { notes: "M07 isolated edit" } });
    assert.equal((await database.appointment.findUniqueOrThrow({ where: { id: appointmentB.id } })).notes, appointmentB.notes);
    const resetRequest = (body: unknown, requestOrigin = origin) => new Request(`${env.APP_URL}/api/demo/reset`, { method: "POST", headers: { Cookie: a.headers.get("cookie") ?? "", Origin: requestOrigin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
    assert.equal((await resetRoute(resetRequest({ confirm: true }, "https://untrusted.invalid"))).status, 403);
    assert.equal((await resetRoute(resetRequest({ confirm: false }))).status, 422);
    assert.equal((await resetRoute(resetRequest({ confirm: true, workspaceId: second.workspaceId }))).status, 422);
    const resetResponse = await resetRoute(resetRequest({ confirm: true }));
    assert.equal(resetResponse.status, 200);
    const reset = await getMe(a.headers);
    assert.notEqual(reset.workspaceId, first.workspaceId);
    assert.equal(await database.appointment.findUnique({ where: { id: appointmentA.id } }), null);
    assert.equal((await getMe(b.headers)).workspaceId, second.workspaceId);
    await assert.rejects(() => resetDemoWorkspace(a.headers), DemoWorkspaceError);
    assert.equal(await templateFingerprint(), before);

    serverEnv.MODE_DEMO = false;
    try {
      await assert.rejects(() => createDemoWorkspace(a.headers), AuthorizationError);
      await assert.rejects(() => requirePatient(a.headers), AuthorizationError);
      assert.equal((await resetRoute(resetRequest({ confirm: true }))).status, 403);
    } finally { serverEnv.MODE_DEMO = true; }

    const expired = await database.demoWorkspace.findUniqueOrThrow({ where: { id: second.workspaceId } });
    await database.demoWorkspace.update({ where: { id: expired.id }, data: { expiresAt: new Date(expired.createdAt.getTime() + 1) } });
    await assert.rejects(() => requirePatient(b.headers), AuthorizationError);
    const cleanup = await cleanupDemoWorkspaces();
    assert.ok(cleanup.removed >= 1);
    assert.equal(await database.user.findUnique({ where: { id: b.id } }), null);
    assert.ok(await database.demoWorkspace.findUnique({ where: { id: reset.workspaceId! } }));
    // Signout deletes the binding session; workspace is denied immediately and cleaned later.
    const signout = await auth.handler(new Request(`${env.APP_URL}/api/auth/sign-out`, { method: "POST", headers: { Cookie: a.headers.get("cookie") ?? "", Origin: origin, "Content-Type": "application/json" }, body: "{}" }));
    assert.equal(signout.status, 200);
    assert.equal((await database.demoWorkspace.findUniqueOrThrow({ where: { id: reset.workspaceId! } })).sessionId, null);
    await cleanupDemoWorkspaces();
    assert.equal(await database.user.findUnique({ where: { id: a.id } }), null);
    assert.equal(await templateFingerprint(), before);
    console.info("Passed: isolated sessions/resources, concurrent provisioning, template protection, reset confirmation/cooldown, disabled mode, expiry and logout cleanup.");
  } finally {
    for (const id of users) {
      const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } });
      if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace));
      await database.session.deleteMany({ where: { userId: id } });
      await database.user.deleteMany({ where: { id } });
    }
    await database.$disconnect();
  }
};
checkDemo().catch((error: unknown) => {
  // Assertion messages contain only fixed labels/statuses; database errors remain hidden.
  console.error(error instanceof assert.AssertionError ? `Demo check failed: ${error.message}` : "Demo check failed; sensitive details are hidden.");
  process.exitCode = 1;
});
