import "server-only";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { readAvailability } from "@/modules/booking/server/catalog-service";
import { availabilitySchema } from "@/modules/booking/contracts";
import { clinicDate, addDays } from "@/modules/booking/server/clinic-time";
import { rescheduleAvailabilitySchema } from "../reschedule-contracts";
import { RescheduleError } from "./reschedule-appointment";

const getRescheduleAvailability = async (id: string, input: unknown, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  const parsed = parseInput(rescheduleAvailabilitySchema, input);
  return database.$transaction(async (tx) => {
    const row = await tx.appointment.findFirst({ where: { id, patientId: scope.patientId, clinicId: scope.clinicId } });
    if (!row) throw new RescheduleError("APPOINTMENT_NOT_FOUND", 404, "Appointment not found.");
    const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } });
    const service = await tx.service.findFirst({ where: { id: row.serviceId, clinicId: clinic.id, isActive: true } });
    const now = new Date(); const today = clinicDate(now, clinic.timezone);
    const eligible = row.status === "CONFIRMED" && now.getTime() < row.startsAt.getTime() - clinic.cancellationNoticeMinutes * 60_000 && now < row.startsAt;
    const slots = eligible && service && parsed.date >= today && parsed.date <= addDays(today, 120) ? await readAvailability(tx, clinic.id, clinic.timezone, { ...row, id: row.serviceId }, parsed.date, parsed.dentistId, now, row.id) : [];
    return availabilitySchema.parse({ date: parsed.date, timezone: clinic.timezone, slots });
  }, { isolationLevel: "RepeatableRead" });
};

export { getRescheduleAvailability };
