import "server-only";
import type { Appointment, Clinic, Patient, Dentist, AppointmentEvent } from "@/shared/generated/prisma/client";
import { toBookingReceipt } from "@/modules/booking/server/booking-receipt";
import { appointmentDetailSchema } from "../contracts";

const appointmentDetailDto = (row: Appointment, clinic: Clinic, patient: Patient, dentist: Dentist, events: AppointmentEvent[], visitId: string | null = null) => appointmentDetailSchema.parse({ ...toBookingReceipt(row, clinic, patient, dentist), asOf: new Date().toISOString(), visitId, serviceId: row.serviceId, dentistId: row.dentistId, version: row.version, createdAt: row.createdAt.toISOString(), cancelledAt: row.cancelledAt?.toISOString() ?? null, cancellationReason: row.cancellationReason, events: events.map((event) => ({ version: event.version, type: event.type, createdAt: event.createdAt.toISOString(), reason: event.reason })) });

export { appointmentDetailDto };
