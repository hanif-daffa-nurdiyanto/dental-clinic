import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";
import { seedCore } from "../prisma/seed/seed-core";
import { seedClinicId, seedId, seedPeople } from "../prisma/seed/seed-data";

const checkSeed = async () => {
  loadEnvironment();
  const env = parseServerEnv(process.env);
  assertDevelopmentMaintenanceTarget(env);
  const { database } = await import("../shared/server/database/client");
  const where = { clinicId: seedClinicId };
  const orderBy = { id: "asc" as const };
  const userIds = seedPeople.map((person) => seedId(`user-${person.key}`));
  const snapshot = async () => {
    const rows = await Promise.all([
      database.clinic.findMany({ where: { id: seedClinicId }, orderBy }),
      database.user.findMany({ where: { id: { in: userIds } }, orderBy }),
      database.account.findMany({ where: { userId: { in: userIds } }, orderBy }),
      database.patient.findMany({ where, orderBy }),
      database.dentist.findMany({ where, orderBy }),
      database.service.findMany({ where, orderBy }),
      database.dentistService.findMany({ where, orderBy: [{ dentistId: "asc" }, { serviceId: "asc" }] }),
      database.availabilityRule.findMany({ where, orderBy }),
      database.scheduleException.findMany({ where, orderBy }),
      database.agreementVersion.findMany({ where, orderBy }),
      database.agreementAcceptance.findMany({ where, orderBy }),
      database.healthProfile.findMany({ where, orderBy }),
      database.emergencyContact.findMany({ where, orderBy }),
      database.onboardingDraft.findMany({ where, orderBy }),
      database.appointment.findMany({ where, orderBy }),
      database.appointmentEvent.findMany({ where, orderBy }),
      database.visitSummary.findMany({ where, orderBy }),
      database.toothRecord.findMany({ where, orderBy }),
      database.toothHistory.findMany({ where, orderBy }),
      database.clinicalTreatment.findMany({ where, orderBy }),
      database.prescription.findMany({ where, orderBy }),
      database.medicalFile.findMany({ where, orderBy }),
      database.clinicalPayment.findMany({ where, orderBy }),
      database.clinicalReceipt.findMany({ where, orderBy }),
      database.clinicalAudit.findMany({ where, orderBy }),
    ]);
    // Hash only in memory; never print credentials, health payloads or fingerprints.
    return { counts: rows.map((items) => items.length), fingerprint: createHash("sha256").update(JSON.stringify(rows)).digest("hex") };
  };
  try {
    const first = await seedCore(database, env);
    const before = await snapshot();
    const second = await seedCore(database, env);
    const after = await snapshot();
    assert.deepEqual(before.counts, [1, 3, 3, 3, 2, 6, 12, 24, 2, 1, 2, 3, 2, 1, 6, 10, 2, 32, 7, 4, 1, 4, 2, 1, 2]);
    assert.deepEqual(after, before, "Repeat seed must preserve all existing records, including timestamps and credential hashes.");
    assert.deepEqual(second, first);
    const bookings = await database.appointment.findMany({ where });
    assert.deepEqual([...new Set(bookings.map((item) => item.status))].sort(), ["CANCELLED", "COMPLETED", "CONFIRMED", "NO_SHOW"]);
    for (const booking of bookings) {
      const anchor = new Date(first.anchor);
      assert.equal(booking.startsAt > anchor, booking.status === "CONFIRMED");
      assert.notEqual(new Intl.DateTimeFormat("en", { timeZone: "Asia/Manila", weekday: "short" }).format(booking.startsAt), "Sun");
    }
    console.info(`Passed: two core seed runs preserve all ${after.counts.reduce((sum, count) => sum + count, 0)} records, credentials and timestamps; four booking statuses and clinic-local dates verified.`);
  } finally {
    await database.$disconnect();
  }
};

checkSeed().catch(() => {
  console.error("Core seed verification failed. Check migrations, target, seed credential and dataset consistency; sensitive details are hidden.");
  process.exitCode = 1;
});
