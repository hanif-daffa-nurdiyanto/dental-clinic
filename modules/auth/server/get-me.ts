import "server-only";
import { requireSession, AuthorizationError } from "@/shared/server/session";
import { database } from "@/shared/server/database/client";
import { meSchema } from "../schemas/me-schema";
import { requireClinicAccess } from "@/shared/server/clinic-access";

const getMe = async (requestHeaders: Headers) => {
  const { user, session } = await requireSession(requestHeaders);
  const patient = await database.patient.findUnique({ where: { userId: user.id }, select: { id: true, clinicId: true, patientNumber: true, firstName: true, lastName: true, mobile: true, onboardingStatus: true, isActive: true, clinic: { select: { name: true, timezone: true, isActive: true } } } });
  if (patient && (!patient.isActive || !patient.clinic.isActive)) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
  const workspaceId = patient ? await requireClinicAccess({ userId: user.id, sessionId: session.id }, patient.clinicId) : null;
  return meSchema.parse({
    user: { id: user.id, name: user.name, email: user.email, emailVerified: user.emailVerified, image: user.image ?? null },
    session: { id: session.id, expiresAt: session.expiresAt.toISOString() },
    workspaceId,
    patient,
  });
};

export { getMe };
