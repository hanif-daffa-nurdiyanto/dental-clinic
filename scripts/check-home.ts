import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
const checkHome = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client"); const { auth } = await import("../shared/server/auth"); const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server"); const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace"); const { deleteClinicalRecords } = await import("../modules/clinical/server");
  const { GET } = await import("../app/api/home/route"); const { getRecordOverview } = await import("../modules/dental-record/server/record-service"); const { getAppointments } = await import("../modules/appointments/server/appointment-service");
  const { getBookingCatalog, getBookingAvailability } = await import("../modules/booking/server/catalog-service"); const { createBooking } = await import("../modules/booking/server/create-booking"); const { cancelAppointment } = await import("../modules/appointments/server/cancel-appointment"); const { rescheduleAppointment } = await import("../modules/appointments/server/reschedule-appointment"); const { getRescheduleAvailability } = await import("../modules/appointments/server/reschedule-availability");
  const { clinicDate, addDays } = await import("../modules/booking/server/clinic-time"); const { markNotifications } = await import("../modules/notifications/server/notification-service");
  const origin = new URL(serverEnv.APP_URL).origin; const users: string[] = []; const scopes: Headers[] = []; let phase = "setup";
  try {
    for (const n of [1, 2]) {
      const email = `m31-${n}-${randomUUID()}@example.invalid`; const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "Synthetic Home patient", password: `M31!${randomUUID()}` }) })); assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id); await database.user.update({ where: { id: user.id }, data: { isDemo: true } }); const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers); await createDemoWorkspace(headers);
    }
    const request = (headers = scopes[0], query = "") => new Request(`${origin}/api/home${query}`, { headers });
    const read = async (headers = scopes[0]) => { const response = await GET(request(headers)); assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store"); return (await response.json()).data; };
    phase = "sources and isolation";
    const home = await read(); const foreign = await read(scopes[1]); const record = await getRecordOverview({}, scopes[0]); const appointments = await getAppointments({}, scopes[0]);
    assert.deepEqual(home.teeth.counts, record.counts); assert.equal(home.next.id, appointments.next?.id); assert.equal(home.next.startsAt, appointments.next?.startsAt); assert.equal(home.recentVisits.length, 2); assert.equal(home.plan.total, 4); assert.equal(home.plan.completed, 2); assert.equal(home.plan.items.filter((row: { state: string }) => row.state === "booked").length, 1); assert.equal(home.unreadCount, 2);
    assert.ok(home.plan.items.every((row: { href: string }) => !foreign.plan.items.some((other: { href: string }) => other.href === row.href && row.href !== "/book-appointment")));
    assert.equal((await GET(request(new Headers()))).status, 401); assert.equal((await GET(request(scopes[0], "?patientId=foreign"))).status, 422);
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: users[0] } });
    await database.patient.update({ where: { id: patient.id }, data: { firstName: "Changed" } }); await database.toothRecord.delete({ where: { patientId_number: { patientId: patient.id, number: 11 } } });
    const changed = await read(); assert.equal(changed.firstName, "Changed"); assert.equal(changed.teeth.counts.unrecorded, 1); assert.equal(changed.teeth.recorded, 31); assert.equal((await read(scopes[1])).firstName, foreign.firstName); assert.deepEqual((await read(scopes[1])).teeth, foreign.teeth);
    phase = "plan reschedule and cancellation";
    const planItem = await database.treatmentPlanItem.findFirstOrThrow({ where: { patientId: patient.id, appointment: { status: "CONFIRMED" } }, include: { appointment: true } }); const current = planItem.appointment!;
    const options = await getRescheduleAvailability(current.id, { date: clinicDate(current.startsAt, home.timezone) }, scopes[0]); const slot = options.slots.find((row) => row.startsAt !== current.startsAt.toISOString())!; assert.ok(slot);
    await rescheduleAppointment(current.id, { idempotencyKey: randomUUID(), expectedVersion: current.version, startsAt: slot.startsAt, dentistId: null }, scopes[0]); assert.equal((await read()).plan.items.find((row: { id: string }) => row.id === planItem.id).startsAt, slot.startsAt);
    await cancelAppointment(current.id, { idempotencyKey: randomUUID(), expectedVersion: current.version + 1, reason: "Other" }, scopes[0]); assert.equal((await read()).plan.items.find((row: { id: string }) => row.id === planItem.id).state, "cancelled"); assert.equal((await read()).plan.completed, 2);
    phase = "booking and notification aggregate";
    const catalog = await getBookingCatalog(scopes[0]); const service = catalog.services.find((row) => row.slug === "cleaning")!; let slots: Awaited<ReturnType<typeof getBookingAvailability>>["slots"] = [];
    for (let day = 1; day <= 5 && slots.length === 0; day++) slots = (await getBookingAvailability({ date: addDays(catalog.today, day), serviceId: service.id }, scopes[0])).slots;
    const booked = await createBooking({ idempotencyKey: randomUUID(), serviceId: service.id, dentistId: null, startsAt: slots[0].startsAt, quote: { durationMinutes: service.durationMinutes, priceType: service.priceType, priceMinor: service.priceMinor, currency: service.currency }, notes: "", emailReminder: false, smsReminder: false }, scopes[0]);
    assert.equal((await read()).next.id, booked.id); assert.equal((await read()).unreadCount, 5); await markNotifications({ action: "read-all", through: new Date().toISOString() }, scopes[0]); assert.equal((await read()).unreadCount, 0);
    phase = "empty partial and withdrawn states";
    const other = await database.patient.findUniqueOrThrow({ where: { userId: users[1] } });
    await database.$transaction(async (tx) => { const where = { patientId: other.id, clinicId: other.clinicId }; await tx.treatmentPlanItem.deleteMany({ where }); await deleteClinicalRecords(tx, other.clinicId); await tx.appointmentEvent.deleteMany({ where: { clinicId: other.clinicId } }); await tx.appointment.deleteMany({ where }); await tx.healthProfile.deleteMany({ where }); await tx.agreementAcceptance.updateMany({ where, data: { withdrawnAt: new Date(), withdrawalReason: "Synthetic test withdrawal" } }); });
    const empty = await read(scopes[1]); assert.equal(empty.next, null); assert.equal(empty.latestVisit, null); assert.equal(empty.recentVisits.length, 0); assert.equal(empty.plan.total, 0); assert.equal(empty.teeth.recorded, 0); assert.equal(empty.teeth.counts.HEALTHY, 0); assert.equal(empty.teeth.counts.unrecorded, 32); assert.equal(empty.health, null); assert.equal(empty.agreement, null); assert.equal(empty.teeth.lastCleaning, null);
    console.info("Passed: owned aggregate matches record/appointments, actual plan links/progress/reschedule/cancel, booking/new next, unread readback, identity/partial-chart isolation and empty/withdrawn states with auth/input guards.");
  } catch (error) { console.error(`Home check failed at ${phase} (${error instanceof Error ? error.name : "error"}); payloads hidden.`); process.exitCode = 1; }
  finally { for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); } await database.$disconnect(); }
};
void checkHome().catch(() => { console.error("Home setup/cleanup failed; payloads hidden."); process.exitCode = 1; });
