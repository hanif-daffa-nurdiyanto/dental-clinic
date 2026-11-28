import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";
import { database } from "./database/client";

class AuthorizationError extends Error {
  readonly status: 401 | 403;
  readonly code: string;

  constructor(status: 401 | 403, code: string) {
    super(status === 401 ? "Authentication required." : "Patient access is unavailable.");
    this.name = "AuthorizationError";
    this.status = status;
    this.code = code;
  }
}

// Call within a Route Handler or a Server Component covered by a loading/Suspense boundary.
// Do not cache either helper globally: the supplied headers identify the current request.
const requireSession = async (requestHeaders?: Headers) => {
  const session = await auth.api.getSession({ headers: requestHeaders ?? await headers(), query: { disableCookieCache: true } });
  if (!session) throw new AuthorizationError(401, "UNAUTHENTICATED");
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
  return { userId: session.user.id, patientId: patient.id, clinicId: patient.clinicId, timezone: patient.clinic.timezone, onboardingStatus: patient.onboardingStatus };
};

export { requireSession, requirePatient, AuthorizationError };
