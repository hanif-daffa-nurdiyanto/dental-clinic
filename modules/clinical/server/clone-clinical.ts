import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "@/shared/generated/prisma/client";

type CloneClinicalInput = {
  sourcePatientId: string;
  patientId: string;
  clinicId: string;
  appointments: Map<string, { id: string; delta: number }>;
};
const cloneClinicalRecords = async (
  tx: Prisma.TransactionClient,
  input: CloneClinicalInput,
) => {
  const { sourcePatientId, patientId, clinicId, appointments } = input;
  const scope = { patientId, clinicId };
  const teeth = new Map<string, string>();
  const toothId = (id: string) => {
    const mapped = teeth.get(id);
    if (!mapped) throw new Error("Missing synthetic tooth relation.");
    return mapped;
  };
  for (const row of await tx.toothRecord.findMany({
    where: { patientId: sourcePatientId },
  })) {
    const id = randomUUID();
    teeth.set(row.id, id);
    await tx.toothRecord.create({
      data: {
        id,
        ...scope,
        number: row.number,
        status: row.status,
        note: row.note,
      },
    });
  }
  for (const row of await tx.visitSummary.findMany({
    where: { patientId: sourcePatientId },
  })) {
    if (!row.isSynthetic)
      throw new Error("Demo cannot clone non-synthetic clinical records.");
    const booking = appointments.get(row.appointmentId);
    if (!booking) throw new Error("Missing synthetic appointment relation.");
    const visitId = randomUUID();
    const shift = (date: Date) => new Date(date.getTime() + booking.delta);
    await tx.visitSummary.create({
      data: {
        id: visitId,
        ...scope,
        appointmentId: booking.id,
        title: row.title,
        description: row.description,
        dentistNote: row.dentistNote,
        aftercare: row.aftercare as Prisma.InputJsonValue,
        occurredAt: shift(row.occurredAt),
        currency: row.currency,
        totalMinor: row.totalMinor,
        isSynthetic: true,
        source: row.source,
        consentSource: row.consentSource,
        consentVersion: row.consentVersion,
        authorName: row.authorName,
        version: row.version,
      },
    });
    const where = { visitId: row.id, patientId: sourcePatientId };
    for (const line of await tx.clinicalTreatment.findMany({ where }))
      await tx.clinicalTreatment.create({
        data: {
          id: randomUUID(),
          ...scope,
          visitId,
          toothRecordId: line.toothRecordId
            ? toothId(line.toothRecordId)
            : null,
          title: line.title,
          description: line.description,
          quantity: line.quantity,
          unitPriceMinor: line.unitPriceMinor,
          amountMinor: line.amountMinor,
        },
      });
    for (const event of await tx.toothHistory.findMany({ where }))
      await tx.toothHistory.create({
        data: {
          id: randomUUID(),
          ...scope,
          visitId,
          toothRecordId: toothId(event.toothRecordId),
          status: event.status,
          description: event.description,
          recordedAt: shift(event.recordedAt),
        },
      });
    for (const rx of await tx.prescription.findMany({ where })) {
      if (!rx.isSynthetic)
        throw new Error("Demo cannot clone non-synthetic prescriptions.");
      await tx.prescription.create({
        data: {
          id: randomUUID(),
          ...scope,
          visitId,
          label: rx.label,
          instructions: rx.instructions,
          issuedAt: shift(rx.issuedAt),
          isSynthetic: true,
          source: rx.source,
        },
      });
    }
    for (const file of await tx.medicalFile.findMany({ where })) {
      if (!file.isSynthetic || file.storageKey)
        throw new Error(
          "Demo clinical seed expects metadata-only synthetic files.",
        );
      await tx.medicalFile.create({
        data: {
          id: randomUUID(),
          ...scope,
          visitId,
          label: file.label,
          category: file.category,
          mimeType: file.mimeType,
          isSynthetic: true,
          source: file.source,
          recordedAt: shift(file.recordedAt),
        },
      });
    }
    for (const payment of await tx.clinicalPayment.findMany({ where })) {
      if (!payment.isSynthetic)
        throw new Error("Demo cannot clone non-synthetic payments.");
      const paymentId = randomUUID();
      await tx.clinicalPayment.create({
        data: {
          id: paymentId,
          ...scope,
          visitId,
          status: payment.status,
          amountMinor: payment.amountMinor,
          currency: payment.currency,
          method: payment.method,
          settledAt: payment.settledAt && shift(payment.settledAt),
          isSynthetic: true,
          source: payment.source,
        },
      });
      const receipt = await tx.clinicalReceipt.findUnique({
        where: { paymentId: payment.id },
      });
      if (receipt) {
        if (!receipt.isSynthetic)
          throw new Error("Demo cannot clone non-synthetic receipts.");
        await tx.clinicalReceipt.create({
          data: {
            id: randomUUID(),
            ...scope,
            visitId,
            paymentId,
            number: `SYNTHETIC-DEMO-${randomUUID()}`,
            amountMinor: receipt.amountMinor,
            currency: receipt.currency,
            issuedAt: shift(receipt.issuedAt),
            isSynthetic: true,
            source: receipt.source,
          },
        });
      }
    }
    for (const audit of await tx.clinicalAudit.findMany({ where }))
      await tx.clinicalAudit.create({
        data: {
          id: randomUUID(),
          ...scope,
          visitId,
          version: audit.version,
          action: audit.action,
          actorSource: audit.actorSource,
          recordedAt: shift(audit.recordedAt),
        },
      });
  }
};

export { cloneClinicalRecords };
