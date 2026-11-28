import { notFound } from "next/navigation";
import { AppointmentDetailScreen, appointments, visitDetails } from "@/modules/appointments";

const generateStaticParams = () => appointments.map((appointment) => ({ "appointment-id": appointment.id }));

const AppointmentDetailPage = async ({ params }: { params: Promise<{ "appointment-id": string }> }) => {
  const { "appointment-id": appointmentId } = await params;
  const appointment = appointments.find((item) => item.id === appointmentId);
  if (!appointment) notFound();

  return <AppointmentDetailScreen appointment={appointment} details={visitDetails[appointmentId]} />;
};

export { generateStaticParams };
export default AppointmentDetailPage;
