import type { AppointmentSummary } from "../contracts";
import type { Appointment } from "../data/appointments-data";

const appointmentView = (row: AppointmentSummary, asOf: string): Appointment => ({ id: row.id, title: row.serviceName, dentist: row.dentistName, date: new Intl.DateTimeFormat("en-CA", { timeZone: row.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(row.startsAt)), time: new Intl.DateTimeFormat("en-US", { timeZone: row.timezone, hour: "numeric", minute: "2-digit" }).format(new Date(row.startsAt)), status: row.status === "CONFIRMED" ? row.startsAt >= asOf ? "upcoming" : "overdue" : row.status === "NO_SHOW" ? "no-show" : row.status === "COMPLETED" ? "completed" : "cancelled" });

export { appointmentView };
