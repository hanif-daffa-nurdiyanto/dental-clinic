import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { clinicDate, clinicInstant, addDays } from "../modules/booking/server/clinic-time";

const checkCreate = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { POST } = await import("../app/api/booking/create/route");
  const clinicId = randomUUID();
  const users: string[] = [];
  const origin = new URL(serverEnv.APP_URL).origin;
  const post = (input: unknown, cookie = "", requestOrigin = origin) => POST(new Request(`${origin}/api/booking/create`, { method: "POST", headers: { Origin: requestOrigin, Cookie: cookie, "Content-Type": "application/json" }, body: JSON.stringify(input) }));
  try {
    await database.clinic.create({ data: { id: clinicId, slug: `m15-${clinicId}`, name: "M15 synthetic clinic" } });
    const cookies: string[] = [];
    for (const number of [1, 2]) {
      const email = `m15-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: `M15 Patient ${number}`, password: `M15!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      cookies.push(response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; "));
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.patient.create({ data: { userId: user.id, clinicId, patientNumber: `M15-${number}`, firstName: "M15", lastName: String(number), onboardingStatus: "COMPLETED" } });
    }
    const service = await database.service.create({ data: { clinicId, slug: "cleaning", name: "M15 cleaning", durationMinutes: 45, bufferBeforeMinutes: 15, bufferAfterMinutes: 10, priceType: "FROM", priceMinor: 50000 } });
    const dentistIds: string[] = [];
    const date = addDays(clinicDate(new Date(), "Asia/Manila"), 1);
    for (const number of [1, 2]) {
      const dentist = await database.dentist.create({ data: { clinicId, slug: `dentist-${number}`, name: `M15 Dentist ${number}` } }); dentistIds.push(dentist.id);
      await database.dentistService.create({ data: { clinicId, dentistId: dentist.id, serviceId: service.id } });
      await database.availabilityRule.create({ data: { clinicId, dentistId: dentist.id, dayOfWeek: new Date(`${date}T12:00:00Z`).getUTCDay(), startMinute: 540, endMinute: 720, slotIntervalMinutes: 30 } });
    }
    const input = { idempotencyKey: randomUUID(), serviceId: service.id, dentistId: null, startsAt: clinicInstant(date, 570, "Asia/Manila")!.toISOString(), quote: { durationMinutes: 45, priceType: "FROM", priceMinor: 50000, currency: "PHP" }, notes: "Synthetic booking note", emailReminder: false, smsReminder: true };
    assert.equal((await post(input)).status, 401);
    assert.equal((await post(input, cookies[0], "https://untrusted.invalid")).status, 403);
    assert.equal((await post({ ...input, patientId: "someone-else" }, cookies[0])).status, 422);
    assert.equal((await post({ ...input, serviceId: "seed-core-service-cleaning" }, cookies[0])).status, 403);
    const [first, replay] = await Promise.all([post(input, cookies[0]), post(input, cookies[0])]);
    assert.equal(first.status, 200); assert.equal(replay.status, 200);
    const dto = (await first.json()).data;
    assert.deepEqual((await replay.json()).data, dto);
    assert.ok(dto.reference.startsWith("TT-"));
    assert.equal(dto.estimatedCostMinor, 50000);
    assert.equal(dto.emailReminder, false);
    assert.equal(await database.appointment.count({ where: { clinicId } }), 1);
    assert.equal(await database.appointmentEvent.count({ where: { clinicId } }), 1);
    const stored = await database.appointment.findUniqueOrThrow({ where: { id: dto.id } });
    assert.equal(stored.blockedStartsAt.getTime(), stored.startsAt.getTime() - 15 * 60_000);
    assert.equal(stored.blockedEndsAt.getTime(), stored.endsAt.getTime() + 10 * 60_000);
    assert.equal((await post({ ...input, notes: "Different request" }, cookies[0])).status, 409);
    assert.equal((await post({ ...input, idempotencyKey: randomUUID(), dentistId: stored.dentistId }, cookies[1])).status, 409);
    const any = await post({ ...input, idempotencyKey: randomUUID() }, cookies[1]);
    assert.equal(any.status, 200);
    const other = (await any.json()).data;
    assert.notEqual(other.dentistName, dto.dentistName);
    const race = { ...input, startsAt: clinicInstant(date, 660, "Asia/Manila")!.toISOString(), dentistId: stored.dentistId };
    const results = await Promise.all(cookies.map((cookie) => post({ ...race, idempotencyKey: randomUUID() }, cookie)));
    assert.deepEqual(results.map((response) => response.status).sort(), [200, 409]);
    assert.equal(await database.appointment.count({ where: { clinicId } }), 3);
    assert.equal(await database.appointmentEvent.count({ where: { clinicId } }), 3);
    await database.service.update({ where: { id: service.id }, data: { priceMinor: 51000 } });
    const changed = await post({ ...race, idempotencyKey: randomUUID() }, cookies[0]);
    assert.equal(changed.status, 409); assert.equal((await changed.json()).error.code, "SERVICE_CHANGED");
    assert.equal((await database.appointment.findUniqueOrThrow({ where: { id: stored.id } })).estimatedCostMinor, 50000);
    const stableReplay = await post(input, cookies[0]);
    assert.equal(stableReplay.status, 200); assert.equal((await stableReplay.json()).data.id, dto.id);
    assert.equal(await database.appointmentEvent.count({ where: { clinicId } }), 3);
    console.info("Passed: scoped auth/Origin, server snapshots/buffers, atomic event, idempotent double-submit, key misuse, Any allocation, same-doctor race and stale quote rejection.");
  } finally {
    await database.appointmentEvent.deleteMany({ where: { clinicId } }); await database.appointment.deleteMany({ where: { clinicId } });
    await database.patient.deleteMany({ where: { clinicId } }); await database.availabilityRule.deleteMany({ where: { clinicId } });
    await database.dentistService.deleteMany({ where: { clinicId } }); await database.dentist.deleteMany({ where: { clinicId } }); await database.service.deleteMany({ where: { clinicId } });
    await database.clinic.deleteMany({ where: { id: clinicId } }); await database.user.deleteMany({ where: { id: { in: users } } }); await database.$disconnect();
  }
};

checkCreate().catch(() => { console.error("Booking creation check failed; credentials and patient payloads hidden."); process.exitCode = 1; });
