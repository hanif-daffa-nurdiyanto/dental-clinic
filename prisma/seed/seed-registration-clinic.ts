import type { Prisma } from "../../shared/generated/prisma/client";
import { seedClinicId, seedId } from "./seed-data";
import { seedCatalog } from "./seed-catalog";

const seedRegistrationClinic = async (tx: Prisma.TransactionClient) => {
  const clinic = await tx.clinic.upsert({ where: { id: "seed-registration-clinic" }, create: { id: "seed-registration-clinic", slug: "seed-registration-clinic", name: "ToothTrackr Dental Clinic", timezone: "Asia/Manila" }, update: {} });
  if (clinic.isDemoTemplate || clinic.slug !== "seed-registration-clinic" || await tx.demoWorkspace.findUnique({ where: { clinicId: clinic.id } })) throw new Error("Invalid registration clinic identity.");
  await seedCatalog(tx, clinic.createdAt, clinic.id, (key) => `seed-registration-${key}`);
  const source = await tx.agreementVersion.findUniqueOrThrow({ where: { id: seedId("agreement-v1"), clinicId: seedClinicId } });
  await tx.agreementVersion.upsert({ where: { id: "seed-registration-agreement-v1" }, create: { id: "seed-registration-agreement-v1", clinicId: clinic.id, version: source.version, title: "Clinic agreement", content: source.content as Prisma.InputJsonValue, contentHash: source.contentHash, publishedAt: source.publishedAt, isActive: true }, update: {} });
};

export { seedRegistrationClinic };
