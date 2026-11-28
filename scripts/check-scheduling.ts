import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import type { Patient, Prisma } from "../shared/generated/prisma/client";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const matchesDatabaseError = (...expected: string[]) => (error: unknown) => {
  let diagnostic = String(error);
  try { diagnostic += JSON.stringify(error); } catch { /* Never print raw database errors. */ }
  return expected.some((identifier) => diagnostic.includes(identifier));
};

const checkScheduling = async () => {
  loadEnvironment();
  assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const marker = randomUUID();
  const clinicIds: string[] = [];
  const userIds: string[] = [];
  const base = Date.parse("2030-01-15T01:00:00.000Z");
  const at = (minutes: number) => new Date(base + minutes * 60_000);

  try {
    const clinic = await database.clinic.create({ data: { slug: `m04-${marker}`, name: "M04 temporary clinic" } });
    clinicIds.push(clinic.id);
    const otherClinic = await database.clinic.create({ data: { slug: `m04-other-${marker}`, name: "M04 temporary other clinic" } });
    clinicIds.push(otherClinic.id);
    const patients: Patient[] = [];
    for (let index = 0; index < 2; index += 1) {
      const user = await database.user.create({ data: { id: randomUUID(), name: "M04 temporary patient", email: `m04-${index}-${marker}@example.invalid` } });
      userIds.push(user.id);
      patients.push(await database.patient.create({ data: { userId: user.id, clinicId: clinic.id, patientNumber: `TEST-${index}-${marker}`, firstName: "M04", lastName: "Temporary" } }));
    }
    const dentist = await database.dentist.create({ data: { clinicId: clinic.id, slug: "dentist-a", name: "M04 dentist A" } });
    const otherDentist = await database.dentist.create({ data: { clinicId: clinic.id, slug: "dentist-b", name: "M04 dentist B" } });
    const remoteDentist = await database.dentist.create({ data: { clinicId: otherClinic.id, slug: "dentist-c", name: "M04 other clinic dentist" } });
    const service = await database.service.create({ data: { clinicId: clinic.id, slug: "cleaning", name: "M04 cleaning", durationMinutes: 45, bufferAfterMinutes: 15, priceMinor: 120000 } });
    const shortService = await database.service.create({ data: { clinicId: clinic.id, slug: "checkup", name: "M04 checkup", durationMinutes: 30, priceMinor: 80000 } });
    const remoteService = await database.service.create({ data: { clinicId: otherClinic.id, slug: "remote", name: "M04 remote", durationMinutes: 30, priceMinor: 80000 } });
    await database.dentistService.createMany({ data: [
      { clinicId: clinic.id, dentistId: dentist.id, serviceId: service.id },
      { clinicId: clinic.id, dentistId: dentist.id, serviceId: shortService.id },
      { clinicId: clinic.id, dentistId: otherDentist.id, serviceId: shortService.id },
      { clinicId: otherClinic.id, dentistId: remoteDentist.id, serviceId: remoteService.id },
    ] });
    const data = (start: number, overrides: Partial<Prisma.AppointmentUncheckedCreateInput> = {}): Prisma.AppointmentUncheckedCreateInput => ({
      clinicId: clinic.id, patientId: patients[0].id, dentistId: dentist.id, serviceId: shortService.id,
      reference: `M04-${randomUUID()}`, idempotencyKey: randomUUID(), requestHash: createHash("sha256").update(randomUUID()).digest("hex"),
      startsAt: at(start), endsAt: at(start + 30), blockedStartsAt: at(start), blockedEndsAt: at(start + 30),
      durationMinutes: 30, serviceName: shortService.name, priceType: "FIXED", estimatedCostMinor: 80000,
      events: { create: { version: 1, type: "CREATED", toStatus: "CONFIRMED", actorUserId: userIds[0] } },
      ...overrides,
    });
    const first = await database.appointment.create({ data: data(0, { serviceId: service.id, serviceName: service.name, durationMinutes: 45, bufferAfterMinutes: 15, endsAt: at(45), blockedEndsAt: at(60), estimatedCostMinor: 120000 }) });
    await assert.rejects(() => database.appointment.create({ data: data(30) }), matchesDatabaseError("appointment_dentist_no_overlap", "23P01"));
    await assert.rejects(() => database.appointment.create({ data: data(-30, { durationMinutes: 60, endsAt: at(30), blockedEndsAt: at(30) }) }), matchesDatabaseError("appointment_dentist_no_overlap", "23P01"));
    await assert.rejects(() => database.appointment.create({ data: data(45) }), matchesDatabaseError("appointment_dentist_no_overlap", "23P01"));
    await database.appointment.create({ data: data(60) }); // Exact buffer boundary is free.
    await database.appointment.create({ data: data(30, { dentistId: otherDentist.id, patientId: patients[1].id }) });
    console.info("Passed: variable durations, overlap, buffers, adjacent boundary, and separate dentists.");

    await database.$transaction(async (transaction) => {
      await transaction.appointment.update({ where: { id: first.id }, data: { status: "CANCELLED", cancelledAt: new Date(), version: { increment: 1 } } });
      await transaction.appointmentEvent.create({ data: { clinicId: clinic.id, appointmentId: first.id, actorUserId: userIds[0], version: 2, type: "CANCELLED", fromStatus: "CONFIRMED", toStatus: "CANCELLED" } });
    });
    const released = await database.appointment.create({ data: data(0) });
    await assert.rejects(() => database.appointment.create({ data: data(180, { idempotencyKey: released.idempotencyKey }) }), matchesDatabaseError("P2002", "23505"));
    const race = await Promise.allSettled(patients.map((patient) => database.appointment.create({ data: data(240, { patientId: patient.id }) })));
    assert.equal(race.filter((result) => result.status === "fulfilled").length, 1);
    const loser = race.find((result) => result.status === "rejected");
    assert.ok(loser?.status === "rejected" && matchesDatabaseError("appointment_dentist_no_overlap", "23P01")(loser.reason));
    console.info("Passed: cancellation releases the slot, idempotency uniqueness, and one winner in concurrent booking.");

    const schedule = (start: number) => ({ startsAt: at(start), endsAt: at(start + 30), blockedStartsAt: at(start), blockedEndsAt: at(start + 30) });
    await assert.rejects(() => database.$transaction(async (transaction) => {
      await transaction.appointmentEvent.create({ data: { clinicId: clinic.id, appointmentId: released.id, version: 2, type: "RESCHEDULED", fromStatus: "CONFIRMED", toStatus: "CONFIRMED" } });
      await transaction.appointment.update({ where: { id: released.id, version: 1 }, data: { ...schedule(60), version: { increment: 1 } } });
    }), matchesDatabaseError("appointment_dentist_no_overlap", "23P01"));
    const unchanged = await database.appointment.findUniqueOrThrow({ where: { id: released.id } });
    assert.equal(unchanged.startsAt.getTime(), at(0).getTime());
    assert.equal(unchanged.version, 1);
    assert.equal(await database.appointmentEvent.count({ where: { appointmentId: released.id } }), 1);
    await database.$transaction(async (transaction) => {
      await transaction.appointment.update({ where: { id: released.id, version: 1 }, data: { ...schedule(120), version: { increment: 1 } } });
      await transaction.appointmentEvent.create({ data: { clinicId: clinic.id, appointmentId: released.id, version: 2, type: "RESCHEDULED", fromStatus: "CONFIRMED", toStatus: "CONFIRMED", previousData: { startsAt: at(0).toISOString() }, nextData: { startsAt: at(120).toISOString() } } });
    });
    assert.equal((await database.appointment.findUniqueOrThrow({ where: { id: released.id } })).version, 2);
    assert.equal(await database.appointmentEvent.count({ where: { appointmentId: released.id } }), 2);
    console.info("Passed: conflicting reschedule rolls back schedule and event; valid reschedule commits both.");

    await assert.rejects(() => database.appointment.create({ data: data(360, { clinicId: otherClinic.id, dentistId: remoteDentist.id, serviceId: remoteService.id }) }), matchesDatabaseError("P2003", "23503"));
    await assert.rejects(() => database.appointment.create({ data: data(360, { dentistId: otherDentist.id, serviceId: service.id }) }), matchesDatabaseError("P2003", "23503"));
    await assert.rejects(() => database.appointment.create({ data: data(360, { endsAt: at(391), blockedEndsAt: at(391) }) }), matchesDatabaseError("appointment_snapshot_check", "23514"));
    await assert.rejects(() => database.appointment.create({ data: data(360, { status: "CANCELLED" }) }), matchesDatabaseError("appointment_status_timestamps_check", "23514"));
    await assert.rejects(() => database.service.create({ data: { clinicId: clinic.id, slug: "bad-free", name: "Invalid", durationMinutes: 30, priceType: "FREE", priceMinor: 100 } }), matchesDatabaseError("service_price_check", "23514"));
    await database.availabilityRule.create({ data: { clinicId: clinic.id, dentistId: dentist.id, dayOfWeek: 1, startMinute: 540, endMinute: 720 } });
    await assert.rejects(() => database.availabilityRule.create({ data: { clinicId: clinic.id, dentistId: dentist.id, dayOfWeek: 7, startMinute: 540, endMinute: 720 } }), matchesDatabaseError("availability_rule_bounds_check", "23514"));
    await database.scheduleException.create({ data: { clinicId: clinic.id, startsAt: at(0), endsAt: at(60) } });
    await assert.rejects(() => database.scheduleException.create({ data: { clinicId: clinic.id, type: "AVAILABLE", startsAt: at(0), endsAt: at(60) } }), matchesDatabaseError("schedule_exception_bounds_check", "23514"));
    console.info("Passed: clinic isolation, dentist-service eligibility, snapshot/status checks, pricing, and schedule rule/exception validation.");
  } finally {
    if (clinicIds.length > 0) await database.$transaction(async (transaction) => {
      const scope = { clinicId: { in: clinicIds } };
      await transaction.appointmentEvent.deleteMany({ where: scope });
      await transaction.appointment.deleteMany({ where: scope });
      await transaction.availabilityRule.deleteMany({ where: scope });
      await transaction.scheduleException.deleteMany({ where: scope });
      await transaction.dentistService.deleteMany({ where: scope });
      await transaction.dentist.deleteMany({ where: scope });
      await transaction.service.deleteMany({ where: scope });
      await transaction.patient.deleteMany({ where: scope });
      await transaction.clinic.deleteMany({ where: { id: { in: clinicIds } } });
      await transaction.user.deleteMany({ where: { id: { in: userIds } } });
    });
    await database.$disconnect();
    console.info("Temporary scheduling check data cleaned up; no showcase seed retained.");
  }
};

checkScheduling().catch(() => {
  console.error("Scheduling check failed. Confirm development target, migrations and constraints. Database details are hidden.");
  process.exitCode = 1;
});
