import type { Prisma } from "../../shared/generated/prisma/client";
import { seedClinicId, seedDentists, seedId, seedServices } from "./seed-data";
import { seedClinicMoment } from "./seed-date";

const seedCatalog = async (transaction: Prisma.TransactionClient, anchor: Date) => {
  for (const dentist of seedDentists) {
    const dentistId = seedId(`dentist-${dentist.slug}`);
    const record = await transaction.dentist.upsert({ where: { id: dentistId }, create: { id: dentistId, clinicId: seedClinicId, ...dentist }, update: {} });
    if (record.clinicId !== seedClinicId) throw new Error("Seed dentist ownership mismatch.");
    for (const service of seedServices) {
      const serviceId = seedId(`service-${service.slug}`);
      const catalog = await transaction.service.upsert({ where: { id: serviceId }, create: { id: serviceId, clinicId: seedClinicId, ...service }, update: {} });
      if (catalog.clinicId !== seedClinicId) throw new Error("Seed service ownership mismatch.");
      await transaction.dentistService.upsert({ where: { clinicId_dentistId_serviceId: { clinicId: seedClinicId, dentistId, serviceId } }, create: { clinicId: seedClinicId, dentistId, serviceId }, update: {} });
    }
    for (const dayOfWeek of [1, 2, 3, 4, 5, 6]) for (const [startMinute, endMinute] of [[540, 720], [780, 1080]]) {
      await transaction.availabilityRule.upsert({ where: { id: seedId(`rule-${dentist.slug}-${dayOfWeek}-${startMinute}`) }, create: { id: seedId(`rule-${dentist.slug}-${dayOfWeek}-${startMinute}`), clinicId: seedClinicId, dentistId, dayOfWeek, startMinute, endMinute, slotIntervalMinutes: 30 }, update: {} });
    }
  }
  await transaction.scheduleException.upsert({ where: { id: seedId("exception-clinic") }, create: { id: seedId("exception-clinic"), clinicId: seedClinicId, type: "BLOCKED", startsAt: seedClinicMoment(anchor, 5, 9), endsAt: seedClinicMoment(anchor, 5, 18), reason: "Synthetic demo clinic closure" }, update: {} });
  await transaction.scheduleException.upsert({ where: { id: seedId("exception-dentist") }, create: { id: seedId("exception-dentist"), clinicId: seedClinicId, dentistId: seedId("dentist-paolo-lim"), type: "BLOCKED", startsAt: seedClinicMoment(anchor, 7, 9), endsAt: seedClinicMoment(anchor, 7, 12), reason: "Synthetic demo dentist leave" }, update: {} });
};

export { seedCatalog };
