import { hashPassword, verifyPassword } from "better-auth/crypto";
import type { Prisma } from "../../shared/generated/prisma/client";
import { seedClinicId, seedId, seedPeople } from "./seed-data";
import { seedClinicMoment } from "./seed-date";

const seedIdentity = async (transaction: Prisma.TransactionClient, anchor: Date, password: string) => {
  for (const person of seedPeople) {
    const userId = seedId(`user-${person.key}`);
    const user = await transaction.user.upsert({ where: { id: userId }, create: { id: userId, name: `${person.firstName} ${person.lastName}`, email: person.email, emailVerified: true }, update: {} });
    if (user.email !== person.email) throw new Error("Seed identity has changed; no credential overwrite is allowed.");
    const accountId = seedId(`account-${person.key}`);
    const existing = await transaction.account.findUnique({ where: { id: accountId } });
    if (existing) {
      if (existing.userId !== userId || existing.providerId !== "credential" || existing.accountId !== userId || !existing.password || !await verifyPassword({ hash: existing.password, password })) throw new Error("Seed credential differs; use the auth recovery flow instead of overwriting it.");
    } else {
      await transaction.account.create({ data: { id: accountId, userId, providerId: "credential", accountId: userId, password: await hashPassword(password) } });
    }
    const patient = await transaction.patient.upsert({ where: { id: seedId(`patient-${person.key}`) }, create: { id: seedId(`patient-${person.key}`), userId, clinicId: seedClinicId, patientNumber: `DEMO-${person.key.toUpperCase()}`, firstName: person.firstName, lastName: person.lastName, dateOfBirth: new Date(person.key === "andrea" ? "1994-03-14T00:00:00Z" : "1990-01-01T00:00:00Z"), mobile: person.mobile, sex: person.key === "andrea" ? "FEMALE" : "PREFER_NOT_TO_SAY", address: "14 Demo Street, Synthetic City", remindEmail: person.status === "COMPLETED", remindSms: person.status === "COMPLETED", remindRecord: person.status === "COMPLETED", onboardingStatus: person.status, createdAt: seedClinicMoment(anchor, person.key === "andrea" ? -200 : -7) }, update: {} });
    if (patient.userId !== userId || patient.clinicId !== seedClinicId) throw new Error("Seed patient ownership mismatch.");
  }
};

export { seedIdentity };
