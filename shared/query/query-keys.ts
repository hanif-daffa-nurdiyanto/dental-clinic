type QueryScope = { userId: string; sessionId: string; workspaceId: string | null };
const sessionKey = (scope: QueryScope) => ["session", scope.userId, scope.sessionId, scope.workspaceId] as const;
const queryKeys = {
  session: sessionKey,
  me: (scope: QueryScope) => [...sessionKey(scope), "me"] as const,
  workspace: (scope: QueryScope) => [...sessionKey(scope), "workspace-discovery"] as const,
  patient: (scope: QueryScope, patientId: string) => [...sessionKey(scope), "patient", patientId] as const,
  resource: (scope: QueryScope, patientId: string, resource: string, filters: Record<string, string | number | boolean | null> = {}) => [...sessionKey(scope), "patient", patientId, resource, filters] as const,
  catalog: (scope: QueryScope, clinicId: string, resource: "services" | "dentists" | "clinic") => [...sessionKey(scope), "clinic", clinicId, resource] as const,
  availability: (scope: QueryScope, clinicId: string, filters: { date: string; serviceId: string; dentistId: string | null; appointmentId?: string }) => [...sessionKey(scope), "clinic", clinicId, "availability", filters] as const,
};
const queryStaleTime = { catalog: 300_000, profile: 60_000, appointments: 30_000, availability: 15_000, record: 60_000, notifications: 15_000, home: 30_000 } as const;

export { queryKeys, queryStaleTime };
export type { QueryScope };
