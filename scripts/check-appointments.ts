import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { clinicDate, addDays } from "../modules/booking/server/clinic-time";

const checkAppointments = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { getAppointments } = await import("../modules/appointments/server/appointment-service");
  const { GET: detail } = await import("../app/api/appointments/[appointment-id]/route");
  const { GET: list } = await import("../app/api/appointments/route");
  const { GET: csv } = await import("../app/api/appointments/export/route");
  const { getBookingCatalog, getBookingAvailability } = await import("../modules/booking/server/catalog-service");
  const { createBooking } = await import("../modules/booking/server/create-booking");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m16-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M16 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const first = await getAppointments({}, scopes[0]);
    assert.deepEqual(first.counts, { all: 6, upcoming: 2, completed: 3, cancelled: 1 });
    const ids: string[] = [];
    for (const page of [1, 2, 3]) ids.push(...(await getAppointments({ page, pageSize: 2 }, scopes[0])).items.map((row) => row.id));
    assert.equal(new Set(ids).size, 6);
    const past = await getAppointments({ filter: "completed" }, scopes[0]);
    assert.equal(past.items.length, 3); assert.ok(past.items.some((row) => row.status === "NO_SHOW"));
    const catalog = await getBookingCatalog(scopes[0]);
    const service = catalog.services.find((row) => row.slug === "cleaning")!;
    let date = addDays(catalog.today, 1); if (new Date(`${date}T12:00:00Z`).getUTCDay() === 0) date = addDays(date, 1);
    const slot = (await getBookingAvailability({ serviceId: service.id, date }, scopes[0])).slots[0];
    assert.ok(slot);
    const created = await createBooking({ serviceId: service.id, startsAt: slot.startsAt, dentistId: null, idempotencyKey: randomUUID(), quote: { durationMinutes: service.durationMinutes, priceType: service.priceType, priceMinor: service.priceMinor, currency: service.currency } }, scopes[0]);
    const updated = await getAppointments({}, scopes[0]);
    assert.equal(updated.total, 7); assert.equal(updated.counts.upcoming, 3); assert.ok(updated.items.some((row) => row.id === created.id));
    const dated = await getAppointments({ date: clinicDate(new Date(created.startsAt), catalog.timezone) }, scopes[0]);
    assert.ok(dated.items.some((row) => row.id === created.id));
    const getDetail = (id: string, headers: Headers) => detail(new Request(`${origin}/api/appointments/${id}`, { headers }), { params: Promise.resolve({ "appointment-id": id }) });
    const own = await getDetail(created.id, scopes[0]); assert.equal(own.status, 200);
    const dto = (await own.json()).data; assert.equal(dto.reference, created.reference); assert.equal(dto.events.length, 1);
    const foreign = await getDetail(created.id, scopes[1]); const missing = await getDetail("does-not-exist", scopes[1]);
    assert.equal(foreign.status, 404); assert.equal(missing.status, 404); assert.deepEqual(await foreign.json(), await missing.json());
    assert.equal((await list(new Request(`${origin}/api/appointments`))).status, 401);
    assert.equal((await list(new Request(`${origin}/api/appointments?patientId=other`, { headers: scopes[0] }))).status, 422);
    assert.equal((await list(new Request(`${origin}/api/appointments?pageSize=1000`, { headers: scopes[0] }))).status, 422);
    await database.appointment.update({ where: { id: created.id }, data: { serviceName: "=SUM(1+1)" } });
    const exported = await csv(new Request(`${origin}/api/appointments/export`, { headers: scopes[0] }));
    assert.equal(exported.status, 200); assert.equal(exported.headers.get("cache-control"), "private, no-store");
    const text = await exported.text(); assert.ok(text.includes(created.reference)); assert.ok(text.includes("\"'=SUM(1+1)\""));
    const otherExport = await csv(new Request(`${origin}/api/appointments/export`, { headers: scopes[1] }));
    assert.ok(!(await otherExport.text()).includes(created.reference));
    console.info("Passed: scoped list/counts/status, stable pagination, new booking readback, clinic date filtering, own detail/history, indistinguishable 404, input limits and CSV formula protection.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkAppointments().catch(() => { console.error("Appointment read check failed; patient payloads hidden."); process.exitCode = 1; });
