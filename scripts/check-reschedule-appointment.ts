import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { clinicDate } from "../modules/booking/server/clinic-time";

const checkReschedule = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { getAppointments } = await import("../modules/appointments/server/appointment-service");
  const { GET: detail } = await import("../app/api/appointments/[appointment-id]/route");
  const { getBookingCatalog, getBookingAvailability } = await import("../modules/booking/server/catalog-service");
  const { POST: reschedule } = await import("../app/api/appointments/[appointment-id]/reschedule/route");
  const { getRescheduleAvailability } = await import("../modules/appointments/server/reschedule-availability");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m18-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M18 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const first = await getAppointments({ filter: "upcoming" }, scopes[0]);
    const id = first.items[0].id;
    const original = await database.appointment.findUniqueOrThrow({ where: { id } });
    const catalog = await getBookingCatalog(scopes[0]);
    const date = clinicDate(original.startsAt, catalog.timezone);
    const availability = (appointmentId = id, headers = scopes[0]) => getRescheduleAvailability(appointmentId, { date, dentistId: original.dentistId }, headers);
    const slots = (await availability()).slots;
    assert.ok(slots.some((slot) => slot.startsAt === original.startsAt.toISOString()));
    const chosen = slots.find((slot) => slot.startsAt !== original.startsAt.toISOString())!; assert.ok(chosen);
    const body = { idempotencyKey: randomUUID(), expectedVersion: original.version, startsAt: chosen.startsAt, dentistId: original.dentistId };
    const post = (appointmentId: string, input: unknown, headers = scopes[0], requestOrigin = origin) => reschedule(new Request(`${origin}/api/appointments/${appointmentId}/reschedule`, { method: "POST", headers: new Headers({ ...Object.fromEntries(headers), Origin: requestOrigin, "Content-Type": "application/json" }), body: JSON.stringify(input) }), { params: Promise.resolve({ "appointment-id": appointmentId }) });
    assert.equal((await post(id, body, new Headers())).status, 401);
    assert.equal((await post(id, body, scopes[0], "https://other.invalid")).status, 403);
    const foreign = await post(id, body, scopes[1]); const missing = await post("does-not-exist", body, scopes[1]);
    assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json());
    await assert.rejects(availability(id, scopes[1]));
    assert.equal((await post(id, { ...body, serviceId: "other" })).status, 422);
    assert.equal((await post(id, { ...body, expectedVersion: original.version + 1 })).status, 409);
    assert.equal((await post(id, { ...body, startsAt: original.startsAt.toISOString() })).status, 409);
    const eventCount = await database.appointmentEvent.count({ where: { appointmentId: id } });
    const responses = await Promise.all([post(id, body), post(id, body)]);
    for (const response of responses) assert.equal(response.status, 200);
    const record = (await responses[0].json()).data;
    assert.equal(record.startsAt, chosen.startsAt); assert.equal(record.version, original.version + 1);
    assert.equal(record.reference, original.reference); assert.equal(record.estimatedCostMinor, original.estimatedCostMinor); assert.equal(record.durationMinutes, original.durationMinutes);
    assert.equal(record.serviceId, original.serviceId); assert.equal(record.status, "CONFIRMED");
    assert.equal(await database.appointmentEvent.count({ where: { appointmentId: id } }), eventCount + 1);
    assert.equal((await post(id, { ...body, startsAt: original.startsAt.toISOString() })).status, 409);
    const general = () => getBookingAvailability({ serviceId: original.serviceId, dentistId: original.dentistId, date }, scopes[0]);
    assert.ok((await general()).slots.some((slot) => slot.startsAt === original.startsAt.toISOString()));
    assert.ok(!(await general()).slots.some((slot) => slot.startsAt === chosen.startsAt));
    const read = await detail(new Request(`${origin}/api/appointments/${id}`, { headers: scopes[0] }), { params: Promise.resolve({ "appointment-id": id }) });
    assert.equal((await read.json()).data.startsAt, chosen.startsAt);
    assert.ok((await getAppointments({}, scopes[0])).items.some((row) => row.id === id && row.startsAt === chosen.startsAt));
    // Two appointments racing for one doctor/time: only one can move.
    const secondId = first.items[1].id;
    const second = await database.appointment.findUniqueOrThrow({ where: { id: secondId } });
    const otherSlots = (await getRescheduleAvailability(secondId, { date, dentistId: original.dentistId }, scopes[0])).slots;
    const raceSlot = (await availability()).slots.find((slot) => slot.startsAt !== chosen.startsAt && otherSlots.some((other) => other.startsAt === slot.startsAt))!; assert.ok(raceSlot);
    const race = await Promise.all([post(id, { ...body, idempotencyKey: randomUUID(), expectedVersion: record.version, startsAt: raceSlot.startsAt }), post(secondId, { ...body, idempotencyKey: randomUUID(), expectedVersion: second.version, startsAt: raceSlot.startsAt })]);
    assert.deepEqual(race.map((response) => response.status).sort(), [200, 409]);
    const loserId = race[0].status === 409 ? id : secondId;
    const loser = await database.appointment.findUniqueOrThrow({ where: { id: loserId } });
    assert.equal(loser.startsAt.toISOString(), loserId === id ? chosen.startsAt : second.startsAt.toISOString());
    const past = await getAppointments({ filter: "completed" }, scopes[0]);
    for (const row of past.items) assert.equal((await post(row.id, { ...body, idempotencyKey: randomUUID() })).status, 409);
    const cancelled = await getAppointments({ filter: "cancelled" }, scopes[0]);
    assert.equal((await post(cancelled.items[0].id, { ...body, idempotencyKey: randomUUID() })).status, 409);
    await database.clinic.update({ where: { id: original.clinicId }, data: { cancellationNoticeMinutes: 1_000_000 } });
    const latest = await database.appointment.findUniqueOrThrow({ where: { id } });
    const cutoff = await post(id, { ...body, idempotencyKey: randomUUID(), expectedVersion: latest.version });
    assert.equal(cutoff.status, 409); assert.equal((await cutoff.json()).error.code, "RESCHEDULE_CUTOFF_PASSED");
    assert.equal((await post(id, body)).status, 200);
    console.info("Passed: scoped exclusion/ownership, auth/origin/input, stale version/unchanged/status/cutoff, idempotent concurrent retry, snapshots and readback, released/occupied intervals, racing moves with loser schedule preserved.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkReschedule().catch(() => { console.error("Reschedule check failed; patient payloads hidden."); process.exitCode = 1; });
