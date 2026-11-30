import { Suspense } from "react";
import { PortalPage } from "@/modules/auth/server-ui";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { VisitSummaryData } from "@/modules/dental-record/server-ui";

type VisitProps = { params: Promise<{ "visit-id": string }> };
const VisitRoute = async ({ params }: VisitProps) => {
  const id = (await params)["visit-id"];
  return <PortalPage path={`/dental-record/${id}`}><VisitSummaryData id={id} /></PortalPage>;
};
const VisitSummaryPage = (props: VisitProps) => <Suspense fallback={<PortalContentSkeleton />}><VisitRoute {...props} /></Suspense>;

export default VisitSummaryPage;
