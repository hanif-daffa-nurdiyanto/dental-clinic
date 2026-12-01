import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkNotifications = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET, PATCH } = await import("../app/api/notifications/route");
  const { publishNotification } = await import("../modules/notifications/server/publish-notification");
  const { seedPatientNotifications } = await import("../modules/notifications/server/seed-notifications");
  const { getBookingCatalog, getBookingAvailability } = await import("../modules/booking/server/catalog-service");
  const { createBooking } = await import("../modules/booking/server/create-booking");
  const { cancelAppointment } = await import("../modules/appointments/server/cancel-appointment");
  const { rescheduleAppointment } = await import("../modules/appointments/server/reschedule-appointment");
  const { addDays } = await import("../modules/booking/server/clinic-time");
  const origin = new URL(serverEnv.APP_URL).origin; const users: string[] = []; const headers: Headers[] = []; let phase = "setup";
  try {
    for (const n of [1, 2]) {
      const email = `m28-${n}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "Synthetic patient", password: `M28!${randomUUID()}` }) })); assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const scope = new Headers({ Origin: origin, Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); headers.push(scope); await createDemoWorkspace(scope);
    }
    const request = (scope = headers[0], query = "") => new Request(`${origin}/api/notifications${query}`, { headers: scope });
    const read = async (scope = headers[0], query = "") => { const response = await GET(request(scope, query)); assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store"); return (await response.json()).data; };
    const mark = (body: unknown, scope = headers[0]) => PATCH(new Request(`${origin}/api/notifications`, { method: "PATCH", headers: scope, body: JSON.stringify(body) }));
    phase = "seed and ownership";
    const initial = await read(); assert.equal(initial.total, 3); assert.equal(initial.unreadCount, 2); assert.equal(initial.items.filter((row: { readAt: string | null }) => row.readAt).length, 1);
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: users[0] } }); const scope = { patientId: patient.id, clinicId: patient.clinicId };
    const id = initial.items.find((row: { readAt: string | null }) => !row.readAt).id;
    const foreign = await mark({ action: "read", id }, headers[1]); const missing = await mark({ action: "read", id: "missing" }, headers[1]); assert.equal(foreign.status, 404); assert.deepEqual(await foreign.json(), await missing.json());
    assert.equal((await GET(request(new Headers()))).status, 401); assert.equal((await GET(request(headers[0], "?patientId=foreign"))).status, 422); assert.equal((await GET(request(headers[0], "?page=-1"))).status, 422);
    assert.equal((await mark({ action: "read", id, patientId: "foreign" })).status, 422); assert.equal((await mark({ action: "read", id }, new Headers({ Cookie: headers[0].get("cookie")! }))).status, 403);
    const copies = await Promise.all([mark({ action: "read", id }), mark({ action: "read", id })]); assert.ok(copies.every((row) => row.status === 200)); assert.equal((await read()).unreadCount, 1);
    await database.$transaction((tx) => seedPatientNotifications(tx, scope)); assert.equal((await read()).unreadCount, 1); assert.equal((await read()).total, 3); assert.equal((await read(headers[1])).unreadCount, 2);
    phase = "booking event transactions";
    const catalog = await getBookingCatalog(headers[0]); const service = catalog.services.find((row) => row.slug === "cleaning")!; let slots: Awaited<ReturnType<typeof getBookingAvailability>>["slots"] = [];
    for (let day = 3; day <= 10 && slots.length < 2; day++) slots = (await getBookingAvailability({ serviceId: service.id, date: addDays(catalog.today, day) }, headers[0])).slots;
    assert.ok(slots.length >= 2);
    const body = { idempotencyKey: randomUUID(), serviceId: service.id, dentistId: null, startsAt: slots[0].startsAt, quote: { durationMinutes: service.durationMinutes, priceType: service.priceType, priceMinor: service.priceMinor, currency: service.currency }, notes: "", emailReminder: false, smsReminder: false };
    const bookings = await Promise.all([createBooking(body, headers[0]), createBooking(body, headers[0])]); const booking = bookings[0]; assert.equal(booking.id, bookings[1].id);
    const move = { idempotencyKey: randomUUID(), expectedVersion: 1, startsAt: slots[1].startsAt, dentistId: null };
    await rescheduleAppointment(booking.id, move, headers[0]); await rescheduleAppointment(booking.id, move, headers[0]);
    const cancel = { idempotencyKey: randomUUID(), expectedVersion: 2, reason: "Other" };
    await cancelAppointment(booking.id, cancel, headers[0]); await cancelAppointment(booking.id, cancel, headers[0]);
    assert.equal(await database.notification.count({ where: { ...scope, sourceKey: { startsWith: `appointment:${booking.id}:` } } }), 3);
    const events = (await read()).items.filter((row: { href: string }) => row.href.endsWith(booking.id)); assert.equal(events.length, 3);
    phase = "pagination and mark-all boundary";
    await database.$transaction(async (tx) => { for (let n = 0; n < 15; n++) await publishNotification(tx, { ...scope, sourceKey: `test:${n}`, kind: "health", title: "Synthetic update", description: "Synthetic pagination example", target: "health" }); });
    const first = await read(); const second = await read(headers[0], "?page=2"); assert.equal(first.items.length, 10); assert.ok(second.items.length > 0); assert.ok(second.items.every((row: { id: string }) => !first.items.some((item: { id: string }) => item.id === row.id))); assert.equal((await read(headers[0], "?page=9999")).page, first.pages);
    const newer = await database.$transaction((tx) => publishNotification(tx, { ...scope, sourceKey: "test:newer", kind: "health", title: "Newer update", description: "After list snapshot", target: "health", createdAt: new Date(Date.parse(first.snapshot) + 1) }));
    assert.equal((await mark({ action: "read-all", through: first.snapshot })).status, 200); assert.equal((await read()).unreadCount, 1); assert.equal((await database.notification.findUniqueOrThrow({ where: { id: newer.id } })).readAt, null); assert.equal((await read(headers[1])).unreadCount, 2);
    console.info("Passed: read/unread seed, resource targets, private auth/Origin/ownership, idempotent single/all reads, preserved seed state, pagination, snapshot boundary and single notifications for booking/create/reschedule/cancel retries.");
  } catch (error) { console.error(`Notifications check failed at ${phase} (${error instanceof Error ? error.name : "error"}); payloads hidden.`); process.exitCode = 1; }
  finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};
void checkNotifications().catch(() => { console.error("Notifications setup/cleanup failed; payloads hidden."); process.exitCode = 1; });
