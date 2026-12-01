import "server-only";
import type { Prisma } from "@/shared/generated/prisma/client";

type NotificationInput = {
  patientId: string; clinicId: string; sourceKey: string;
  kind: "appointment" | "record" | "receipt" | "health";
  title: string; description: string;
  target: "appointment" | "visit" | "health"; targetId?: string;
  createdAt?: Date; readAt?: Date;
};
// Call inside the resource mutation transaction; retries preserve both content and read status.
const publishNotification = (tx: Prisma.TransactionClient, input: NotificationInput) => tx.notification.upsert({
  where: { patientId_sourceKey: { patientId: input.patientId, sourceKey: input.sourceKey } },
  create: input, update: {},
});
const publishAppointmentNotification = (tx: Prisma.TransactionClient, row: { id: string; patientId: string; clinicId: string; version: number; serviceName: string; startsAt: Date }, event: "created" | "rescheduled" | "cancelled", timezone: string) => {
  const when = new Intl.DateTimeFormat("en-GB", { timeZone: timezone, dateStyle: "medium", timeStyle: "short" }).format(row.startsAt);
  const titles = { created: "Appointment confirmed", rescheduled: "Appointment rescheduled", cancelled: "Appointment cancelled" };
  return publishNotification(tx, { patientId: row.patientId, clinicId: row.clinicId, sourceKey: `appointment:${row.id}:${row.version}:${event}`, kind: "appointment", title: titles[event], description: `${row.serviceName} · ${when} (${timezone}).`, target: "appointment", targetId: row.id });
};
export { publishNotification, publishAppointmentNotification };
