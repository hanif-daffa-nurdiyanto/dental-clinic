import "server-only";
import { Suspense, type ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthorizationError } from "@/shared/server/session";
import { requireAcceptedAgreement, AgreementError } from "@/modules/onboarding/server/agreement-service";
import { getMe } from "./get-me";
import { PortalSessionProvider } from "../components/portal-session-provider";

const ProtectedOnboarding = async ({ step, children }: { step: "agreement" | "health"; children: ReactNode }) => {
  const requestHeaders = await headers();
  const identity = await getMe(requestHeaders).catch((error: unknown) => {
    if (error instanceof AuthorizationError) redirect(error.status === 401 ? "/login" : "/access-unavailable");
    throw error;
  });
  if (!identity.patient) redirect("/create-account");
  if (identity.patient.onboardingStatus === "COMPLETED") redirect("/");
  if (step === "health") await requireAcceptedAgreement(requestHeaders).catch((error: unknown) => {
    if (error instanceof AuthorizationError && error.code === "AGREEMENT_REQUIRED") redirect("/clinic-agreement");
    if (error instanceof AuthorizationError || error instanceof AgreementError) redirect("/access-unavailable");
    throw error;
  });
  return <PortalSessionProvider identity={identity} path={step === "health" ? "/health-check" : "/clinic-agreement"}>{children}</PortalSessionProvider>;
};
const OnboardingPage = (props: { step: "agreement" | "health"; children: ReactNode }) => <Suspense fallback={<div role="status" className="p-6 text-secondary">Loading onboarding…</div>}><ProtectedOnboarding {...props} /></Suspense>;

export { OnboardingPage };
