import { Suspense } from "react";
import { PortalPage } from "@/modules/auth/server-ui";
import { AppointmentLoadingScreen } from "@/modules/appointments";
import { AppointmentDetailData } from "@/modules/appointments/server-ui";

type DetailProps = { params: Promise<{ "appointment-id": string }> };
const DetailRoute = async ({ params }: DetailProps) => {
  const id = (await params)["appointment-id"];
  return <PortalPage path={`/my-appointments/${id}/reschedule`}><AppointmentDetailData id={id} reschedule /></PortalPage>;
};
const AppointmentDetailPage = (props: DetailProps) => <Suspense fallback={<AppointmentLoadingScreen />}><DetailRoute {...props} /></Suspense>;

export default AppointmentDetailPage;
