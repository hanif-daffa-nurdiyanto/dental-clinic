"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { QueryProvider } from "@/shared/query/query-provider";
import type { QueryScope } from "@/shared/query/query-keys";
import { authClient } from "../auth-client";
import { meQueryOptions } from "../queries/me-query";
import { useDemoSession } from "@/modules/demo/components/demo-provider";

const MeBootstrap = ({ scope, onWorkspace }: { scope: QueryScope; onWorkspace: (id: string | null) => void }) => {
  const { data } = useQuery(meQueryOptions(scope, true));
  useEffect(() => { if (data) onWorkspace(data.workspaceId); }, [data, onWorkspace]);
  return null;
};
const AuthenticatedQueries = ({ identity, onUnauthorized, children }: { identity: QueryScope; onUnauthorized: () => void; children: ReactNode }) => {
  const [workspaceId, setWorkspaceId] = useState<string | null>();
  const scope = { ...identity, workspaceId: workspaceId ?? null };
  return <QueryProvider scope={scope} scopeReady={workspaceId !== undefined} onUnauthorized={onUnauthorized}><MeBootstrap scope={scope} onWorkspace={setWorkspaceId} />{children}</QueryProvider>;
};
const AuthQueryProvider = ({ children }: { children: ReactNode }) => {
  const { revision } = useDemoSession();
  const { data, isPending, error, refetch } = authClient.useSession();
  const scope: QueryScope | null = data && !isPending && !error ? { userId: data.user.id, sessionId: data.session.id, workspaceId: null } : null;
  const onUnauthorized = () => { void refetch({ query: { disableCookieCache: true } }); };
  if (scope) return <AuthenticatedQueries key={`${scope.userId}:${scope.sessionId}:${revision}`} identity={scope} onUnauthorized={onUnauthorized}>{children}</AuthenticatedQueries>;
  return <QueryProvider scope={null} onUnauthorized={onUnauthorized}>{children}</QueryProvider>;
};

export { AuthQueryProvider };
