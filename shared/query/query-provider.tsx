"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createQueryClient, clearSessionCache } from "./query-client";
import type { QueryScope } from "./query-keys";

type QueryProviderProps = { scope: QueryScope | null; scopeReady?: boolean; onUnauthorized: () => void; children: ReactNode };
const QueryScopeContext = createContext<QueryScope | null>(null);
const useQueryScope = () => useContext(QueryScopeContext);

const SessionQueryProvider = ({ scope, scopeReady = true, onUnauthorized, children }: QueryProviderProps) => {
  const [client] = useState(() => createQueryClient({ onUnauthorized }));
  const mountGeneration = useRef(0);
  useEffect(() => {
    const generation = ++mountGeneration.current;
    const isCurrentGeneration = () => mountGeneration.current === generation;
    return () => {
      // Strict Mode immediately remounts effects; do not clear its live client.
      queueMicrotask(() => {
        if (isCurrentGeneration()) void clearSessionCache(client);
      });
    };
  }, [client]);
  return <QueryClientProvider client={client}><QueryScopeContext value={scopeReady ? scope : null}>{children}</QueryScopeContext></QueryClientProvider>;
};
const QueryProvider = (props: QueryProviderProps) => <SessionQueryProvider key={props.scope ? JSON.stringify(props.scope) : "anonymous"} {...props} />;

export { QueryProvider, useQueryScope };
