import assert from "node:assert/strict";
import test from "node:test";
import { calculateAvailability, type AvailabilityInput } from "../modules/booking/server/availability-engine";
import { clinicDate, clinicInstant } from "../modules/booking/server/clinic-time";

const base: AvailabilityInput = { date: "2026-12-01", timezone: "Asia/Manila", now: new Date("2026-11-30T00:00:00Z"), duration: 45, before: 0, after: 0, dentists: [{ id: "a" }, { id: "b" }], rules: ["a", "b"].map((dentistId) => ({ dentistId, startMinute: 540, endMinute: 720, slotIntervalMinutes: 30 })), exceptions: [], appointments: [] };
const instant = (minute: number) => clinicInstant(base.date, minute, base.timezone)!;
test("duration/buffers fit work windows and intervals use half-open boundaries", () => {
  assert.deepEqual(calculateAvailability(base).map((slot) => slot.time), ["09:00", "09:30", "10:00", "10:30", "11:00"]);
  const input = { ...base, before: 15, after: 15, appointments: [{ dentistId: "a", blockedStartsAt: instant(600), blockedEndsAt: instant(660) }] };
  const slots = calculateAvailability(input);
  assert.ok(!slots.some((slot) => slot.time === "09:00"));
  assert.deepEqual(slots.find((slot) => slot.time === "10:00")?.dentistIds, ["b"]);
  assert.deepEqual(slots.find((slot) => slot.time === "09:30")?.dentistIds, ["b"]);
  const adjacent = calculateAvailability({ ...base, duration: 30, appointments: [{ dentistId: "a", blockedStartsAt: instant(570), blockedEndsAt: instant(600) }] });
  assert.deepEqual(adjacent.find((slot) => slot.time === "09:00")?.dentistIds, ["a", "b"]);
  assert.deepEqual(adjacent.find((slot) => slot.time === "09:30")?.dentistIds, ["b"]);
});
test("clinic closure wins over additions; dentist blocks preserve Any union", () => {
  const added = { dentistId: "a", type: "AVAILABLE" as const, startsAt: instant(780), endsAt: instant(840) };
  assert.ok(calculateAvailability({ ...base, exceptions: [added] }).some((slot) => slot.time === "13:00"));
  const closure = { dentistId: null, type: "BLOCKED" as const, startsAt: instant(0), endsAt: instant(1440) };
  assert.equal(calculateAvailability({ ...base, exceptions: [added, closure] }).length, 0);
  assert.deepEqual(calculateAvailability({ ...base, exceptions: [{ ...closure, dentistId: "a" }] })[0].dentistIds, ["b"]);
});
test("adjacent work rules combine but lunch gaps and elapsed times do not", () => {
  const rules = [{ dentistId: "a", startMinute: 540, endMinute: 600, slotIntervalMinutes: 30 }, { dentistId: "a", startMinute: 600, endMinute: 660, slotIntervalMinutes: 30 }];
  assert.ok(calculateAvailability({ ...base, rules, duration: 60 }).some((slot) => slot.time === "09:30"));
  assert.ok(!calculateAvailability({ ...base, rules: [rules[0], { ...rules[1], startMinute: 630 }], duration: 60 }).some((slot) => slot.time === "09:30"));
  assert.ok(calculateAvailability({ ...base, now: instant(600) }).every((slot) => slot.startsAt > instant(600).toISOString()));
});
test("clinic dates and UTC conversion handle offsets and DST gaps/ambiguity", () => {
  assert.equal(clinicDate(new Date("2026-11-30T20:00:00Z"), "Asia/Manila"), "2026-12-01");
  assert.equal(clinicInstant("2026-03-08", 150, "America/New_York"), null);
  assert.equal(clinicInstant("2026-11-01", 90, "America/New_York")?.toISOString(), "2026-11-01T05:30:00.000Z");
});
