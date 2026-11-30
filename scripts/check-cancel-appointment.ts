import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { clinicDate } from "../modules/booking/server/clinic-time";

const checkCancellation = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { getAppointments } = await import("../modules/appointments/server/appointment-service");
  const { GET: detail } = await import("../app/api/appointments/[appointment-id]/route");
  const { getBookingCatalog, getBookingAvailability } = await import("../modules/booking/server/catalog-service");
  const { POST: cancel } = await import("../app/api/appointments/[appointment-id]/cancel/route");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m17-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M17 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const first = await getAppointments({ filter: "upcoming" }, scopes[0]);
    const id = first.items[0].id;
    const original = await database.appointment.findUniqueOrThrow({ where: { id } });
    const eventCount = () => database.appointmentEvent.count({ where: { appointmentId: id } });
    const beforeEvents = await eventCount();
    const body = { idempotencyKey: randomUUID(), expectedVersion: original.version, reason: "Schedule conflict" };
    const post = (appointmentId: string, input: unknown, headers = scopes[0], requestOrigin = origin) => cancel(new Request(`${origin}/api/appointments/${appointmentId}/cancel`, { method: "POST", headers: new Headers({ ...Object.fromEntries(headers), Origin: requestOrigin, "Content-Type": "application/json" }), body: JSON.stringify(input) }), { params: Promise.resolve({ "appointment-id": appointmentId }) });
    assert.equal((await post(id, body, new Headers())).status, 401);
    assert.equal((await post(id, body, scopes[0], "https://other.invalid")).status, 403);
    const foreign = await post(id, body, scopes[1]); const missing = await post("does-not-exist", body, scopes[1]);
    assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json());
    assert.equal((await post(id, { ...body, patientId: "other" })).status, 422);
    assert.equal((await post(id, { ...body, reason: "invalid" })).status, 422);
    assert.equal((await post(id, { ...body, expectedVersion: original.version + 1 })).status, 409);
    assert.equal(await eventCount(), beforeEvents);
    const catalog = await getBookingCatalog(scopes[0]);
    const date = clinicDate(original.startsAt, catalog.timezone);
    const availability = () => getBookingAvailability({ serviceId: original.serviceId, dentistId: original.dentistId, date }, scopes[0]);
    assert.ok(!(await availability()).slots.some((slot) => slot.startsAt === original.startsAt.toISOString()));
    const results = await Promise.all([post(id, body), post(id, body)]);
    for (const response of results) assert.equal(response.status, 200);
    const records = await Promise.all(results.map(async (response) => (await response.json()).data));
    assert.equal(records[0].cancelledAt, records[1].cancelledAt);
    assert.equal(records[0].version, original.version + 1); assert.equal(records[0].reference, original.reference);
    assert.equal(records[0].cancellationReason, body.reason); assert.equal(records[0].status, "CANCELLED");
    assert.equal(await eventCount(), beforeEvents + 1);
    assert.equal((await post(id, { ...body, reason: "Cost" })).status, 409);
    assert.equal((await post(id, { ...body, idempotencyKey: randomUUID() })).status, 409);
    assert.ok((await availability()).slots.some((slot) => slot.startsAt === original.startsAt.toISOString()));
    const updated = await getAppointments({ filter: "cancelled" }, scopes[0]);
    assert.equal(updated.counts.upcoming, 1); assert.equal(updated.total, 2); assert.ok(updated.items.some((row) => row.id === id));
    const read = await detail(new Request(`${origin}/api/appointments/${id}`, { headers: scopes[0] }), { params: Promise.resolve({ "appointment-id": id }) });
    assert.equal((await read.json()).data.cancelledAt, records[0].cancelledAt);
    const past = await getAppointments({ filter: "completed" }, scopes[0]);
    for (const row of past.items) assert.equal((await post(row.id, { ...body, idempotencyKey: randomUUID(), expectedVersion: 1 })).status, 409);
    const second = await database.appointment.findUniqueOrThrow({ where: { id: first.items[1].id } });
    await database.clinic.update({ where: { id: original.clinicId }, data: { cancellationNoticeMinutes: 1_000_000 } });
    const cutoff = await post(second.id, { idempotencyKey: randomUUID(), expectedVersion: second.version, reason: null });
    assert.equal(cutoff.status, 409); assert.equal((await cutoff.json()).error.code, "CANCELLATION_CUTOFF_PASSED");
    assert.equal((await database.appointment.findUniqueOrThrow({ where: { id: second.id } })).version, second.version);
    assert.equal((await post(id, body)).status, 200);
    assert.equal(await eventCount(), beforeEvents + 1);
    console.info("Passed: cancellation ownership/origin/input checks, stale version, concurrent idempotent retry, reason/timestamp/event persistence, slot release, terminal statuses, cutoff and replay after policy change.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkCancellation().catch(() => { console.error("Cancellation check failed; patient payloads hidden."); process.exitCode = 1; });
