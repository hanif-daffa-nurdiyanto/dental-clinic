import "server-only";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient } from "@/shared/server/session";
import { visitSummarySchema } from "../visit-contracts";
import { fileDto, prescriptionDto } from "./record-service";

const getVisitSummary = async (id: string, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(async (tx) => {
    const visit = await tx.visitSummary.findFirst({ where: { id, ...where } });
    if (!visit) return null;
    const appointment = await tx.appointment.findFirst({ where: { id: visit.appointmentId, ...where, status: "COMPLETED" } });
    if (!appointment) return null;
    const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } });
    const children = { visitId: visit.id, ...where };
    const treatments = await tx.clinicalTreatment.findMany({ where: children, orderBy: { id: "asc" } });
    const teeth = await tx.toothRecord.findMany({ where });
    const files = await tx.medicalFile.findMany({ where: children, orderBy: [{ recordedAt: "asc" }, { id: "asc" }] });
    const prescriptions = await tx.prescription.findMany({ where: children, orderBy: [{ issuedAt: "asc" }, { id: "asc" }] });
    const payments = await tx.clinicalPayment.findMany({ where: children, orderBy: { id: "asc" } });
    const receipts = await tx.clinicalReceipt.findMany({ where: children });
    const next = await tx.appointment.findFirst({ where: { ...where, status: "CONFIRMED", startsAt: { gt: new Date() } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] });
    const paidMinor = payments.filter((row) => row.status === "SETTLED").reduce((sum, row) => sum + row.amountMinor, 0);
    const totalMinor = treatments.reduce((sum, row) => sum + row.amountMinor, 0);
    if (totalMinor !== visit.totalMinor || paidMinor > totalMinor || payments.some((row) => row.currency !== visit.currency)) throw new Error("Visit billing is inconsistent.");
    return visitSummarySchema.parse({ ...visit, appointmentId: appointment.id, reference: appointment.reference, clinicName: clinic.name, occurredAt: visit.occurredAt.toISOString(), startsAt: appointment.startsAt.toISOString(), endsAt: appointment.endsAt.toISOString(), timezone: scope.timezone, consent: { source: visit.consentSource, version: visit.consentVersion }, treatments: treatments.map((row) => ({ id: row.id, title: row.title, description: row.description, toothNumber: teeth.find((tooth) => tooth.id === row.toothRecordId)?.number ?? null, quantity: row.quantity, unitPriceMinor: row.unitPriceMinor, amountMinor: row.amountMinor })), files: files.map((row) => fileDto(row, visit, Boolean(scope.workspaceId))), prescriptions: prescriptions.map((row) => prescriptionDto(row, visit)), payments: payments.map((row) => {
      const receipt = receipts.find((item) => item.paymentId === row.id);
      if (receipt && (row.status !== "SETTLED" || receipt.amountMinor !== row.amountMinor || receipt.currency !== row.currency)) throw new Error("Receipt is inconsistent.");
      return { id: row.id, status: row.status, amountMinor: row.amountMinor, currency: row.currency, method: row.method, settledAt: row.settledAt?.toISOString() ?? null, isSynthetic: row.isSynthetic, receipt: receipt ? { id: receipt.id, number: receipt.number, amountMinor: receipt.amountMinor, currency: receipt.currency, issuedAt: receipt.issuedAt.toISOString(), isSynthetic: receipt.isSynthetic } : null };
    }), billing: { totalMinor, paidMinor, balanceMinor: totalMinor - paidMinor, currency: visit.currency, status: totalMinor === 0 ? "NO_CHARGE" : paidMinor === totalMinor ? "PAID" : paidMinor > 0 ? "PARTIALLY_PAID" : "UNPAID" }, nextAppointment: next && { id: next.id, serviceName: next.serviceName, startsAt: next.startsAt.toISOString() } });
  }, { isolationLevel: "RepeatableRead" });
};

export { getVisitSummary };
