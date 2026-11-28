import type { Prisma } from "../../shared/generated/prisma/client";
import { seedClinicId, seedDentists, seedId, seedServices } from "./seed-data";
import { seedClinicMoment } from "./seed-date";

const seedCatalog = async (transaction: Prisma.TransactionClient, anchor: Date, clinicId = seedClinicId, idFor = seedId) => {
  for (const dentist of seedDentists) {
    const dentistId = idFor(`dentist-${dentist.slug}`);
    const record = await transaction.dentist.upsert({ where: { id: dentistId }, create: { id: dentistId, clinicId, ...dentist }, update: {} });
    if (record.clinicId !== clinicId) throw new Error("Seed dentist ownership mismatch.");
    for (const service of seedServices) {
      const serviceId = idFor(`service-${service.slug}`);
      const catalog = await transaction.service.upsert({ where: { id: serviceId }, create: { id: serviceId, clinicId, ...service }, update: {} });
      if (catalog.clinicId !== clinicId) throw new Error("Seed service ownership mismatch.");
      await transaction.dentistService.upsert({ where: { clinicId_dentistId_serviceId: { clinicId, dentistId, serviceId } }, create: { clinicId, dentistId, serviceId }, update: {} });
    }
    for (const dayOfWeek of [1, 2, 3, 4, 5, 6]) for (const [startMinute, endMinute] of [[540, 720], [780, 1080]]) {
      await transaction.availabilityRule.upsert({ where: { id: idFor(`rule-${dentist.slug}-${dayOfWeek}-${startMinute}`) }, create: { id: idFor(`rule-${dentist.slug}-${dayOfWeek}-${startMinute}`), clinicId, dentistId, dayOfWeek, startMinute, endMinute, slotIntervalMinutes: 30 }, update: {} });
    }
  }
  await transaction.scheduleException.upsert({ where: { id: idFor("exception-clinic") }, create: { id: idFor("exception-clinic"), clinicId, type: "BLOCKED", startsAt: seedClinicMoment(anchor, 5, 9), endsAt: seedClinicMoment(anchor, 5, 18), reason: "Synthetic demo clinic closure" }, update: {} });
  await transaction.scheduleException.upsert({ where: { id: idFor("exception-dentist") }, create: { id: idFor("exception-dentist"), clinicId, dentistId: idFor("dentist-paolo-lim"), type: "BLOCKED", startsAt: seedClinicMoment(anchor, 7, 9), endsAt: seedClinicMoment(anchor, 7, 12), reason: "Synthetic demo dentist leave" }, update: {} });
};

export { seedCatalog };
