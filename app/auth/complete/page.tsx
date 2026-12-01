import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getMe } from "@/modules/auth/server/get-me";
import { postLoginPath, safePortalPath } from "@/modules/auth/redirects";
import { AuthorizationError } from "@/shared/server/session";
const GoogleComplete = async ({ searchParams }: { searchParams: Promise<{ returnTo?: string }> }) => {
  const returnTo = safePortalPath((await searchParams).returnTo);
  const identity = await getMe(await headers()).catch((error: unknown) => { if (error instanceof AuthorizationError) redirect(error.status === 401 ? "/auth/google-error" : "/access-unavailable"); throw error; });
  redirect(postLoginPath(identity, returnTo));
};
const GoogleCompletePage = (props: { searchParams: Promise<{ returnTo?: string }> }) => <Suspense fallback={<p role="status" className="p-6">Completing sign-in…</p>}><GoogleComplete {...props} /></Suspense>;
export default GoogleCompletePage;
