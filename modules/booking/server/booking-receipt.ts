import "server-only";
import type { Appointment, Clinic, Patient, Dentist } from "@/shared/generated/prisma/client";
import { bookingReceiptSchema } from "../create-contracts";

const toBookingReceipt = (record: Appointment, clinic: Clinic, patient: Patient, dentist: Dentist) => bookingReceiptSchema.parse({ id: record.id, reference: record.reference, status: record.status, serviceName: record.serviceName, startsAt: record.startsAt.toISOString(), endsAt: record.endsAt.toISOString(), durationMinutes: record.durationMinutes, priceType: record.priceType, estimatedCostMinor: record.estimatedCostMinor, currency: record.currency, dentistName: dentist.name, clinicName: clinic.name, timezone: clinic.timezone, patientFirstName: patient.firstName, notes: record.notes, emailReminder: record.emailReminder, smsReminder: record.smsReminder, cancellationDeadline: new Date(record.startsAt.getTime() - clinic.cancellationNoticeMinutes * 60_000).toISOString() });

export { toBookingReceipt };
