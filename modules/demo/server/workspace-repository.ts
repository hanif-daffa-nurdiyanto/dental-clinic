import "server-only";
import { database } from "@/shared/server/database/client";
import { requirePatient, AuthorizationError } from "@/shared/server/session";

// Resource identifiers are filters within the session's scope, never scope selectors.
const getDemoAppointment = async (id: string, requestHeaders: Headers) => {
  const scope = await requirePatient(requestHeaders);
  if (!scope.workspaceId) throw new AuthorizationError(403, "DEMO_WORKSPACE_REQUIRED");
  return database.appointment.findFirst({ where: { id, clinicId: scope.clinicId, patientId: scope.patientId } });
};

export { getDemoAppointment };
