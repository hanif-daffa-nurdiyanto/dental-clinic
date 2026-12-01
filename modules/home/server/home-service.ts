import "server-only";
import { readDemoAssets } from "@/modules/demo-assets/server/read-assets";
import { z } from "zod";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import { clinicDate } from "@/modules/booking/server/clinic-time";
import { healthFromRecord, getHealthProgress } from "@/modules/onboarding/health-contracts";
import { homeSchema } from "../contracts";

const getHome = async (input: unknown, headers: Headers) => {
  parseInput(z.object({}).strict(), input); const scope = await requirePortalPatient(headers);
  const assets = scope.workspaceId ? await readDemoAssets() : null;
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(async (tx) => {
    const now = new Date();
    const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId }, select: { firstName: true, user: { select: { isDemo: true } }, clinic: { select: { name: true, cancellationNoticeMinutes: true } } } });
    const next = await tx.appointment.findFirst({ where: { ...where, status: "CONFIRMED", startsAt: { gte: now } }, orderBy: [{ startsAt: "asc" }, { id: "asc" }], include: { dentist: { select: { name: true, slug: true } } } });
    const lastCancelled = await tx.appointment.findFirst({ where: { ...where, status: "CANCELLED", cancelledAt: { not: null } }, orderBy: [{ cancelledAt: "desc" }, { id: "asc" }], select: { serviceName: true, cancelledAt: true } });
    const teeth = await tx.toothRecord.findMany({ where, select: { status: true, updatedAt: true } });
    const count = (status: string) => teeth.filter((row) => row.status === status).length;
    const recentVisits = await tx.visitSummary.findMany({ where, take: 3, orderBy: [{ occurredAt: "desc" }, { id: "asc" }], select: { id: true, title: true, occurredAt: true, authorName: true, dentistNote: true, isSynthetic: true } });
    const lastCleaning = await tx.appointment.findFirst({ where: { ...where, status: "COMPLETED", completedAt: { lte: now }, service: { slug: "cleaning" } }, orderBy: [{ completedAt: "desc" }, { id: "asc" }], select: { completedAt: true } });
    const health = await tx.healthProfile.findFirst({ where });
    const progress = health && getHealthProgress(healthFromRecord(health));
    const agreement = await tx.agreementAcceptance.findFirst({ where: { ...where, withdrawnAt: null, agreedToTerms: true }, orderBy: [{ acceptedAt: "desc" }, { id: "asc" }], select: { acceptedAt: true, agreementVersion: { select: { version: true } } } });
    const total = await tx.treatmentPlanItem.count({ where });
    const completed = await tx.treatmentPlanItem.count({ where: { ...where, appointment: { status: "COMPLETED" } } });
    const plan = await tx.treatmentPlanItem.findMany({ where, take: 8, orderBy: { position: "asc" }, include: { appointment: { select: { id: true, status: true, startsAt: true, visit: { select: { id: true } } } } } });
    const unreadCount = await tx.notification.count({ where: { ...where, readAt: null } });
    const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: scope.timezone, hour: "numeric", hourCycle: "h23" }).format(now));
    const deadline = next && new Date(next.startsAt.getTime() - patient.clinic.cancellationNoticeMinutes * 60_000);
    const latest = recentVisits[0];
    return homeSchema.parse({
      asOf: now.toISOString(), timezone: scope.timezone, today: clinicDate(now, scope.timezone), firstName: patient.firstName, greeting: hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening", clinicName: patient.clinic.name, clinicAsset: assets?.clinic ?? null, isSynthetic: patient.user.isDemo || recentVisits.some((row) => row.isSynthetic),
      next: next && { id: next.id, serviceName: next.serviceName, startsAt: next.startsAt.toISOString(), endsAt: next.endsAt.toISOString(), dentistName: next.dentist.name, dentistAsset: assets?.[next.dentist.slug as "maria-santos" | "paolo-lim"] ?? null, cancellationDeadline: deadline!.toISOString(), canReschedule: now < deadline! },
      lastCancelled: lastCancelled && { serviceName: lastCancelled.serviceName, cancelledAt: lastCancelled.cancelledAt!.toISOString() },
      teeth: { recorded: teeth.length, counts: { HEALTHY: count("HEALTHY"), WATCH: count("WATCH"), FILLING: count("FILLING"), CAVITY: count("CAVITY"), CROWN: count("CROWN"), MISSING: count("MISSING"), unrecorded: 32 - teeth.length }, updatedAt: teeth.length > 0 ? new Date(Math.max(...teeth.map((row) => row.updatedAt.getTime()))).toISOString() : null, lastCleaning: lastCleaning?.completedAt?.toISOString() ?? null },
      latestVisit: latest ? { id: latest.id, occurredAt: latest.occurredAt.toISOString(), authorName: latest.authorName, dentistNote: latest.dentistNote } : null,
      health: health && { updatedAt: health.updatedAt.toISOString(), submittedAt: health.submittedAt?.toISOString() ?? null, answered: progress!.answered, skipped: progress!.skipped, total: progress!.total, complete: Boolean(health.submittedAt) && progress!.answered + progress!.skipped === progress!.total },
      agreement: agreement && { version: agreement.agreementVersion.version, acceptedAt: agreement.acceptedAt.toISOString() },
      plan: { total, completed, items: plan.map((item) => {
        const appointment = item.appointment;
        const state = !appointment ? "planned" : appointment.status === "COMPLETED" ? "done" : appointment.status === "CANCELLED" ? "cancelled" : appointment.status === "NO_SHOW" ? "missed" : appointment.startsAt >= now ? "booked" : "pending";
        return { id: item.id, title: item.title, state, isSynthetic: item.isSynthetic, startsAt: appointment?.startsAt.toISOString() ?? null, href: appointment?.visit ? `/dental-record/${appointment.visit.id}` : appointment ? `/my-appointments/${appointment.id}` : "/book-appointment" };
      }) },
      recentVisits: recentVisits.map((row) => ({ id: row.id, title: row.title, occurredAt: row.occurredAt.toISOString(), authorName: row.authorName, isSynthetic: row.isSynthetic })), unreadCount,
    });
  }, { isolationLevel: "RepeatableRead" });
};
export { getHome };
