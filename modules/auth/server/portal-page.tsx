import "server-only";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthorizationError } from "@/shared/server/session";
import { getMe } from "./get-me";
import { postLoginPath, safePortalPath } from "../redirects";
import { PortalSessionProvider } from "../components/portal-session-provider";

const PortalLoading = () => <PortalContentSkeleton />;
const ProtectedPortal = async ({ path, children }: { path: string; children: ReactNode }) => {
  const identity = await getMe(await headers()).catch((error: unknown) => {
    if (error instanceof AuthorizationError) {
      if (error.status === 401) redirect(`/login?returnTo=${encodeURIComponent(safePortalPath(path))}`);
      redirect("/access-unavailable");
    }
    throw error;
  });
  const destination = postLoginPath(identity, path);
  if (destination !== safePortalPath(path)) redirect(destination);
  return <PortalSessionProvider identity={identity} path={path}>{children}</PortalSessionProvider>;
};
const PortalPage = (props: { path: string; children: ReactNode }) => <Suspense fallback={<PortalLoading />}><ProtectedPortal {...props} /></Suspense>;

export { PortalPage, PortalLoading };
