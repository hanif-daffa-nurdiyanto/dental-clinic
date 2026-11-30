import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AuthorizationError } from "@/shared/server/session";
import { getAppointment } from "./appointment-service";
import { getBookingCatalog } from "@/modules/booking/server/catalog-service";
import { RescheduleScreen } from "@/modules/booking";
import { LiveAppointmentDetail } from "../components/live-appointment-detail";

const AppointmentDetailData = async ({ id, reschedule = false }: { id: string; reschedule?: boolean }) => {
  const record = await getAppointment(id, await headers()).catch((error: unknown) => {
    if (error instanceof AuthorizationError) {
      if (error.status === 401) redirect(`/login?returnTo=${encodeURIComponent(`/my-appointments/${id}`)}`);
      if (error.code === "PATIENT_PROFILE_REQUIRED") redirect("/create-account");
      if (error.code === "ONBOARDING_REQUIRED") redirect("/");
      redirect("/access-unavailable");
    }
    throw error;
  });
  if (!record) notFound();
  if (reschedule) return <RescheduleScreen appointment={record} catalog={await getBookingCatalog(await headers())} />;
  return <LiveAppointmentDetail initial={record} />;
};

export { AppointmentDetailData };
