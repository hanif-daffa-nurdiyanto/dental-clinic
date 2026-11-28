"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "../auth-client";
import type { Me } from "../schemas/me-schema";

const PortalIdentityContext = createContext<Me | null>(null);
const usePortalIdentity = () => useContext(PortalIdentityContext);
const PortalSessionProvider = ({ identity, path, children }: { identity: Me; path: string; children: ReactNode }) => {
  const { data, isPending, error, refetch } = authClient.useSession();
  const router = useRouter();
  const [expired, setExpired] = useState(false);
  const expiresAt = new Date(data?.session.expiresAt ?? identity.session.expiresAt).getTime();
  const matches = data?.user.id === identity.user.id && data?.session.id === identity.session.id;
  useEffect(() => {
    const timer = window.setTimeout(() => { setExpired(true); void refetch({ query: { disableCookieCache: true } }); }, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt, refetch]);
  useEffect(() => {
    if (!isPending && (!matches || expired)) {
      router.replace(`/login?returnTo=${encodeURIComponent(path)}`);
      router.refresh();
    }
  }, [isPending, matches, expired, path, router]);
  if (isPending || error || !matches || expired) return <div role="status" className="p-6 text-secondary">Checking your session…</div>;
  return <PortalIdentityContext value={identity}>{children}</PortalIdentityContext>;
};

export { PortalSessionProvider, usePortalIdentity };
