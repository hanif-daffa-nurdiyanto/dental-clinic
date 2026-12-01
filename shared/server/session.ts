import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";
import { database } from "./database/client";
import { AuthorizationError } from "./authorization-error";
import { requireClinicAccess } from "./clinic-access";

// Call within a Route Handler or a Server Component covered by a loading/Suspense boundary.
// Do not cache either helper globally: the supplied headers identify the current request.
const requireSession = async (requestHeaders?: Headers) => {
  const session = await auth.api.getSession({ headers: requestHeaders ?? await headers(), query: { disableCookieCache: true } });
  if (!session) throw new AuthorizationError(401, "UNAUTHENTICATED");
  if ((await database.user.findUnique({ where: { id: session.user.id }, select: { portalClosedAt: true } }))?.portalClosedAt) throw new AuthorizationError(401, "UNAUTHENTICATED");
  return session;
};

const requirePatient = async (requestHeaders?: Headers) => {
  const session = await requireSession(requestHeaders);
  const patient = await database.patient.findUnique({
    where: { userId: session.user.id },
    select: { id: true, userId: true, clinicId: true, isActive: true, onboardingStatus: true, clinic: { select: { isActive: true, timezone: true } } },
  });
  if (!patient) throw new AuthorizationError(403, "PATIENT_PROFILE_REQUIRED");
  if (!patient.isActive || !patient.clinic.isActive) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
  const workspaceId = await requireClinicAccess({ userId: session.user.id, sessionId: session.session.id }, patient.clinicId);
  return { userId: session.user.id, sessionId: session.session.id, workspaceId, patientId: patient.id, clinicId: patient.clinicId, timezone: patient.clinic.timezone, onboardingStatus: patient.onboardingStatus };
};

const requirePortalPatient = async (requestHeaders?: Headers) => {
  const patient = await requirePatient(requestHeaders);
  if (patient.onboardingStatus !== "COMPLETED") throw new AuthorizationError(403, "ONBOARDING_REQUIRED");
  return patient;
};

export { requireSession, requirePatient, requirePortalPatient, AuthorizationError };
