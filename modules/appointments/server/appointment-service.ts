import "server-only";
import type { Prisma, Appointment } from "@/shared/generated/prisma/client";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { appointmentDetailDto } from "./detail-mapper";
import { clinicDate, clinicInstant } from "@/modules/booking/server/clinic-time";
import { listInputSchema, exportInputSchema, appointmentListSchema, appointmentSummarySchema } from "../contracts";

const summary = (row: Appointment, names: Map<string, string>, clinicName: string, timezone: string) => appointmentSummarySchema.parse({ id: row.id, reference: row.reference, status: row.status, serviceName: row.serviceName, startsAt: row.startsAt.toISOString(), endsAt: row.endsAt.toISOString(), durationMinutes: row.durationMinutes, dentistName: names.get(row.dentistId) ?? "Dentist unavailable", clinicName, timezone });
const statusWhere = (filter: string, now: Date): Prisma.AppointmentWhereInput => {
  if (filter === "upcoming") return { status: "CONFIRMED", startsAt: { gte: now } };
  if (filter === "cancelled") return { status: "CANCELLED" };
  if (filter === "completed") return { OR: [{ status: { in: ["COMPLETED", "NO_SHOW"] } }, { status: "CONFIRMED", startsAt: { lt: now } }] };
  return {};
};
const dateWhere = (date: string | undefined, timezone: string): Prisma.AppointmentWhereInput => {
  if (!date) return {};
  const start = clinicInstant(date, 0, timezone); const end = clinicInstant(date, 1440, timezone);
  return start && end ? { startsAt: { gte: start, lt: end } } : { id: { in: [] } };
};
const getAppointments = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(listInputSchema, input);
  const scope = await requirePortalPatient(headers);
  return database.$transaction(async (tx) => {
    const now = new Date();
    const base: Prisma.AppointmentWhereInput = { patientId: scope.patientId, clinicId: scope.clinicId, ...dateWhere(parsed.date, scope.timezone) };
    const counts = { all: await tx.appointment.count({ where: base }), upcoming: await tx.appointment.count({ where: { AND: [base, statusWhere("upcoming", now)] } }), completed: await tx.appointment.count({ where: { AND: [base, statusWhere("completed", now)] } }), cancelled: await tx.appointment.count({ where: { AND: [base, statusWhere("cancelled", now)] } }) };
    const total = counts[parsed.filter]; const pages = Math.max(1, Math.ceil(total / parsed.pageSize)); const page = Math.min(parsed.page, pages); const skip = (page - 1) * parsed.pageSize;
    let rows: Appointment[];
    if (parsed.filter === "all") {
      const future = skip < counts.upcoming ? await tx.appointment.findMany({ where: { AND: [base, statusWhere("upcoming", now)] }, orderBy: [{ startsAt: "asc" }, { id: "asc" }], skip, take: parsed.pageSize }) : [];
      const history = future.length < parsed.pageSize ? await tx.appointment.findMany({ where: { AND: [base, { NOT: statusWhere("upcoming", now) }] }, orderBy: [{ startsAt: "desc" }, { id: "desc" }], skip: Math.max(0, skip - counts.upcoming), take: parsed.pageSize - future.length }) : [];
      rows = [...future, ...history];
    } else rows = await tx.appointment.findMany({ where: { AND: [base, statusWhere(parsed.filter, now)] }, orderBy: [{ startsAt: parsed.filter === "upcoming" ? "asc" : "desc" }, { id: parsed.filter === "upcoming" ? "asc" : "desc" }], skip, take: parsed.pageSize });
    const next = await tx.appointment.findFirst({ where: { patientId: scope.patientId, clinicId: scope.clinicId, ...statusWhere("upcoming", now) }, orderBy: [{ startsAt: "asc" }, { id: "asc" }] });
    const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId }, select: { name: true } });
    const dentists = await tx.dentist.findMany({ where: { clinicId: scope.clinicId, id: { in: [...new Set([...rows.map((row) => row.dentistId), ...(next ? [next.dentistId] : [])])] } }, select: { id: true, name: true } });
    const names = new Map(dentists.map((row) => [row.id, row.name]));
    return appointmentListSchema.parse({ items: rows.map((row) => summary(row, names, clinic.name, scope.timezone)), ...parsed, page, total, pages, asOf: now.toISOString(), today: clinicDate(now, scope.timezone), counts, next: next && summary(next, names, clinic.name, scope.timezone) });
  }, { isolationLevel: "RepeatableRead" });
};
const getAppointment = async (id: string, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) return null;
  return database.$transaction(async (tx) => {
    const row = await tx.appointment.findFirst({ where: { id, patientId: scope.patientId, clinicId: scope.clinicId } });
    if (!row) return null;
    const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } });
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
    const dentist = await tx.dentist.findUniqueOrThrow({ where: { id: row.dentistId } });
    const events = await tx.appointmentEvent.findMany({ where: { appointmentId: row.id, clinicId: scope.clinicId }, orderBy: { version: "asc" } });
    const visit = await tx.visitSummary.findFirst({ where: { appointmentId: row.id, patientId: scope.patientId, clinicId: scope.clinicId }, select: { id: true } });
    return appointmentDetailDto(row, clinic, patient, dentist, events, visit?.id ?? null);
  }, { isolationLevel: "RepeatableRead" });
};
class HistoryExportError extends Error { readonly status = 413; readonly code = "EXPORT_TOO_LARGE"; constructor() { super("Choose a status or date to export fewer than 10000 appointments."); } }
const exportAppointments = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(exportInputSchema, input); const scope = await requirePortalPatient(headers); const now = new Date();
  const rows = await database.appointment.findMany({ where: { AND: [{ patientId: scope.patientId, clinicId: scope.clinicId }, dateWhere(parsed.date, scope.timezone), statusWhere(parsed.filter, now)] }, orderBy: [{ startsAt: "desc" }, { id: "desc" }], take: 10001 });
  if (rows.length > 10000) throw new HistoryExportError();
  const dentists = await database.dentist.findMany({ where: { clinicId: scope.clinicId, id: { in: [...new Set(rows.map((row) => row.dentistId))] } }, select: { id: true, name: true } });
  const names = new Map(dentists.map((row) => [row.id, row.name]));
  const cell = (value: string) => `"${(/^[\s]*[=+\-@]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  const csv = [["Reference", "Service", "Clinic date", "Clinic time", "Timezone", "Dentist", "Status", "Price type", "Estimated cost (minor units)", "Currency"], ...rows.map((row) => [row.reference, row.serviceName, clinicDate(row.startsAt, scope.timezone), new Intl.DateTimeFormat("en-GB", { timeZone: scope.timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(row.startsAt), scope.timezone, names.get(row.dentistId) ?? "Dentist unavailable", row.status, row.priceType, row.estimatedCostMinor?.toString() ?? "", row.currency])].map((row) => row.map(cell).join(",")).join("\r\n");
  return `\ufeff${csv}\r\n`;
};

export { getAppointments, getAppointment, exportAppointments, HistoryExportError };
