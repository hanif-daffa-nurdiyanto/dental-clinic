"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { QueryProvider } from "@/shared/query/query-provider";
import type { QueryScope } from "@/shared/query/query-keys";
import { authClient } from "../auth-client";
import { meQueryOptions } from "../queries/me-query";

const MeBootstrap = ({ scope }: { scope: QueryScope }) => { useQuery(meQueryOptions(scope)); return null; };
const AuthQueryProvider = ({ children }: { children: ReactNode }) => {
  const { data, isPending, error, refetch } = authClient.useSession();
  const scope: QueryScope | null = data && !isPending && !error ? { userId: data.user.id, sessionId: data.session.id, workspaceId: null } : null;
  return <QueryProvider scope={scope} onUnauthorized={() => { void refetch({ query: { disableCookieCache: true } }); }}>{scope && <MeBootstrap scope={scope} />}{children}</QueryProvider>;
};

export { AuthQueryProvider };
