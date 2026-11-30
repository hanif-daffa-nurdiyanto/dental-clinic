"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { authClient } from "../auth-client";
import type { Me } from "../schemas/me-schema";

import { PortalIdentityContext, usePortalIdentity } from "./portal-identity-context";
const PortalSessionProvider = ({ identity, path, children }: { identity: Me; path: string; children: ReactNode }) => {
  const liveIdentity = usePortalIdentity();
  const currentIdentity = liveIdentity?.user.id === identity.user.id && liveIdentity.session.id === identity.session.id && liveIdentity.workspaceId === identity.workspaceId ? liveIdentity : identity;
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
  if (isPending || error || !matches || expired) return <PortalContentSkeleton />;
  return <PortalIdentityContext value={currentIdentity}>{children}</PortalIdentityContext>;
};

export { PortalSessionProvider, usePortalIdentity };
