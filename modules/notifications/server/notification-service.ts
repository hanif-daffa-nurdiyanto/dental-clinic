import "server-only";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { notificationListInput, notificationListSchema, markNotificationsSchema } from "../contracts";

class NotificationNotFound extends Error {}
const getNotifications = async (input: unknown, headers: Headers) => {
  const { page: requested } = parseInput(notificationListInput, input);
  const scope = await requirePortalPatient(headers);
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(async (tx) => {
    const snapshot = new Date();
    const total = await tx.notification.count({ where });
    const unreadCount = await tx.notification.count({ where: { ...where, readAt: null } });
    const pages = Math.max(1, Math.ceil(total / 10)); const page = Math.min(requested, pages);
    const rows = await tx.notification.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * 10, take: 10 });
    // Resolve targets in the same scope; never trust arbitrary stored URLs or foreign IDs.
    const appointments = await tx.appointment.findMany({ where: { ...where, id: { in: rows.filter((row) => row.target === "appointment" && row.targetId).map((row) => row.targetId!) } }, select: { id: true } });
    const visits = await tx.visitSummary.findMany({ where: { ...where, id: { in: rows.filter((row) => row.target === "visit" && row.targetId).map((row) => row.targetId!) } }, select: { id: true } });
    const items = rows.map((row) => ({ id: row.id, kind: row.kind, title: row.title, description: row.description, createdAt: row.createdAt.toISOString(), readAt: row.readAt?.toISOString() ?? null,
      href: row.target === "appointment" ? (appointments.some((item) => item.id === row.targetId) ? `/my-appointments/${encodeURIComponent(row.targetId!)}` : "/my-appointments") : row.target === "visit" ? (visits.some((item) => item.id === row.targetId) ? `/dental-record/${encodeURIComponent(row.targetId!)}` : "/dental-record") : "/health-profile",
    }));
    return notificationListSchema.parse({ items, page, pages, total, unreadCount, snapshot: snapshot.toISOString(), timezone: scope.timezone });
  }, { isolationLevel: "RepeatableRead" });
};
const markNotifications = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(markNotificationsSchema, input); const scope = await requirePortalPatient(headers);
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    const patient = await tx.patient.findFirst({ where: { id: scope.patientId, clinicId: scope.clinicId, userId: scope.userId, isActive: true, onboardingStatus: "COMPLETED", clinic: { isActive: true, isDemoTemplate: false } } });
    if (!patient) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
    const where = { patientId: scope.patientId, clinicId: scope.clinicId };
    if (parsed.action === "read") {
      const row = await tx.notification.findFirst({ where: { ...where, id: parsed.id } });
      if (!row) throw new NotificationNotFound();
      await tx.notification.updateMany({ where: { ...where, id: row.id, readAt: null }, data: { readAt: new Date() } });
    } else {
      const now = new Date(); const through = new Date(Math.min(now.getTime(), new Date(parsed.through).getTime()));
      await tx.notification.updateMany({ where: { ...where, readAt: null, createdAt: { lte: through } }, data: { readAt: now } });
    }
    return { unreadCount: await tx.notification.count({ where: { ...where, readAt: null } }) };
  });
};
export { getNotifications, markNotifications, NotificationNotFound };
