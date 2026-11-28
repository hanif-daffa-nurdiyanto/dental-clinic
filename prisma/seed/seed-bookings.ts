import { createHash } from "node:crypto";
import type { Prisma } from "../../shared/generated/prisma/client";
import { seedBookings, seedClinicId, seedId } from "./seed-data";
import { seedClinicMoment } from "./seed-date";

const seedBookingsData = async (transaction: Prisma.TransactionClient, anchor: Date) => {
  for (const fixture of seedBookings) {
    const id = seedId(`appointment-${fixture.key}`);
    const existing = await transaction.appointment.findUnique({ where: { id } });
    if (existing) {
      if (existing.clinicId !== seedClinicId || existing.patientId !== seedId("patient-andrea")) throw new Error("Seed appointment ownership mismatch.");
      continue;
    }
    const service = await transaction.service.findUniqueOrThrow({ where: { id: seedId(`service-${fixture.service}`) } });
    const startsAt = seedClinicMoment(anchor, fixture.offset, fixture.hour, fixture.minute);
    const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
    const createdAt = fixture.status === "CONFIRMED" ? anchor : new Date(startsAt.getTime() - 7 * 86400_000);
    await transaction.appointment.create({ data: { id, clinicId: seedClinicId, patientId: seedId("patient-andrea"), dentistId: seedId(`dentist-${fixture.dentist}`), serviceId: service.id, reference: `DEMO-${fixture.key.toUpperCase()}`, idempotencyKey: seedId(`booking-${fixture.key}`), requestHash: createHash("sha256").update(JSON.stringify({ fixture, startsAt: startsAt.toISOString() })).digest("hex"), startsAt, endsAt, blockedStartsAt: new Date(startsAt.getTime() - service.bufferBeforeMinutes * 60_000), blockedEndsAt: new Date(endsAt.getTime() + service.bufferAfterMinutes * 60_000), durationMinutes: service.durationMinutes, bufferBeforeMinutes: service.bufferBeforeMinutes, bufferAfterMinutes: service.bufferAfterMinutes, serviceName: service.name, priceType: service.priceType, estimatedCostMinor: service.priceMinor, currency: service.currency, anyAvailableDentist: fixture.anyAvailableDentist, notes: "Synthetic demo appointment", createdAt, events: { create: { id: seedId(`event-${fixture.key}-created`), version: 1, type: "CREATED", toStatus: "CONFIRMED", actorUserId: seedId("user-andrea"), createdAt } } } });
    if (fixture.status !== "CONFIRMED") {
      const eventAt = fixture.status === "CANCELLED" ? new Date(startsAt.getTime() - 86400_000) : endsAt;
      await transaction.appointment.update({ where: { id }, data: { version: 2, status: fixture.status, ...(fixture.status === "CANCELLED" ? { cancelledAt: eventAt, cancellationReason: "Synthetic demo cancellation" } : fixture.status === "COMPLETED" ? { completedAt: eventAt } : { noShowAt: eventAt }), events: { create: { id: seedId(`event-${fixture.key}-terminal`), version: 2, type: fixture.status, fromStatus: "CONFIRMED", toStatus: fixture.status, actorUserId: seedId("user-andrea"), createdAt: eventAt, reason: "Synthetic demo lifecycle event" } } } });
    }
  }
};

export { seedBookingsData };
