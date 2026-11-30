import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AuthorizationError } from "@/shared/server/session";
import { getVisitSummary } from "./visit-service";
import { VisitSummaryScreen } from "../components/visit-summary-screen";

const VisitSummaryData = async ({ id }: { id: string }) => {
  const record = await getVisitSummary(id, await headers()).catch((error: unknown) => {
    if (error instanceof AuthorizationError) {
      if (error.status === 401) redirect(`/login?returnTo=${encodeURIComponent(`/dental-record/${id}`)}`);
      if (error.code === "PATIENT_PROFILE_REQUIRED") redirect("/create-account");
      if (error.code === "ONBOARDING_REQUIRED") redirect("/");
      redirect("/access-unavailable");
    }
    throw error;
  });
  if (!record) notFound();
  return <VisitSummaryScreen initial={record} />;
};

export { VisitSummaryData };
