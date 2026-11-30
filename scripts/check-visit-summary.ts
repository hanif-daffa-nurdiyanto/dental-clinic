import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkVisitSummary = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET: read } = await import("../app/api/dental-record/visits/[id]/route");
  const { getAppointment } = await import("../modules/appointments/server/appointment-service");
  const { safePortalPath } = await import("../modules/auth/redirects");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m22-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M22 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const workspace = await database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: users[0] } });
    const visits = await database.visitSummary.findMany({ where: { clinicId: workspace.clinicId } }); assert.equal(visits.length, 2);
    const get = (id: string, headers = scopes[0], query = "") => read(new Request(`${origin}/api/dental-record/visits/${id}${query}`, { headers }), { params: Promise.resolve({ id }) });
    const data = async (id: string) => { const response = await get(id); assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store"); return (await response.json()).data; };
    const summaries = await Promise.all(visits.map((row) => data(row.id)));
    const paid = summaries.find((row) => row.billing.status === "PAID")!; const unpaid = summaries.find((row) => row.billing.status === "UNPAID")!; assert.ok(paid); assert.ok(unpaid);
    assert.equal(paid.billing.totalMinor, 180000); assert.equal(paid.billing.paidMinor, 180000); assert.equal(paid.billing.balanceMinor, 0); assert.ok(paid.payments[0].receipt.number);
    assert.equal(unpaid.billing.totalMinor, 200000); assert.equal(unpaid.billing.paidMinor, 0); assert.equal(unpaid.billing.balanceMinor, 200000); assert.equal(unpaid.payments[0].receipt, null);
    assert.notEqual(paid.title, unpaid.title); assert.notEqual(paid.authorName, unpaid.authorName); assert.notEqual(paid.occurredAt, unpaid.occurredAt);
    assert.deepEqual(paid.files.map((row: { category: string }) => row.category).sort(), ["AFTER", "BEFORE"]);
    assert.equal(paid.aftercare.length, 1); assert.equal(paid.prescriptions.length, 1); assert.ok(paid.dentistNote); assert.equal(unpaid.prescriptions.length, 0);
    const expectedNext = await database.appointment.findFirstOrThrow({ where: { clinicId: workspace.clinicId, status: "CONFIRMED", startsAt: { gt: new Date() } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] });
    for (const summary of summaries) { assert.equal(summary.nextAppointment.id, expectedNext.id); assert.equal(summary.treatments.reduce((sum: number, row: { amountMinor: number }) => sum + row.amountMinor, 0), summary.billing.totalMinor); assert.equal(summary.isSynthetic, true); assert.equal(JSON.stringify(summary).includes("storageKey"), false); assert.equal(safePortalPath(`/dental-record/${summary.id}`), `/dental-record/${summary.id}`); assert.equal((await getAppointment(summary.appointmentId, scopes[0]))?.visitId, summary.id); }
    assert.equal((await get(paid.id, new Headers())).status, 401); assert.equal((await get(paid.id, scopes[0], "?patientId=other")).status, 422);
    const foreign = await get(paid.id, scopes[1]); const missing = await get("does-not-exist", scopes[1]); assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json());
    const payment = unpaid.payments[0];
    await database.clinicalPayment.update({ where: { id: payment.id }, data: { status: "SETTLED", amountMinor: 50000, settledAt: new Date() } });
    const partial = await data(unpaid.id); assert.equal(partial.billing.status, "PARTIALLY_PAID"); assert.equal(partial.billing.paidMinor, 50000); assert.equal(partial.billing.balanceMinor, 150000); assert.equal(partial.payments[0].receipt, null);
    await database.clinicalPayment.update({ where: { id: payment.id }, data: { status: "VOIDED", settledAt: null } });
    const voided = await data(unpaid.id); assert.equal(voided.billing.paidMinor, 0); assert.equal(voided.billing.status, "UNPAID");
    await database.clinicalPayment.delete({ where: { id: payment.id } });
    const noPayment = await data(unpaid.id); assert.equal(noPayment.payments.length, 0); assert.equal(noPayment.billing.balanceMinor, 200000);
    const future = await database.appointment.findMany({ where: { clinicId: workspace.clinicId, status: "CONFIRMED" } });
    const { cancelAppointment } = await import("../modules/appointments/server/cancel-appointment");
    for (const row of future) await cancelAppointment(row.id, { idempotencyKey: randomUUID(), expectedVersion: row.version, reason: null }, scopes[0]);
    assert.equal((await data(paid.id)).nextAppointment, null);
    console.info("Passed: distinct scoped visit summaries, treatment totals/notes/aftercare/files, actual receipt, pending/partial/void/no-payment balances, next appointment/no-next state, appointment link, return path and private 404/input/auth guards.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkVisitSummary().catch(() => { console.error("Visit summary check failed; patient payloads hidden."); process.exitCode = 1; });
