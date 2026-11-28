import { notFound } from "next/navigation";
import { appointments, visitDetails } from "@/modules/appointments";
import { RescheduleScreen } from "@/modules/booking";

const generateStaticParams = () => appointments.filter((appointment) => appointment.status === "upcoming" && visitDetails[appointment.id]).map((appointment) => ({ "appointment-id": appointment.id }));

const ReschedulePage = async ({ params }: { params: Promise<{ "appointment-id": string }> }) => {
  const { "appointment-id": appointmentId } = await params;
  const appointment = appointments.find((item) => item.id === appointmentId);
  const details = visitDetails[appointmentId];
  if (!appointment || appointment.status !== "upcoming" || !details) notFound();

  return <RescheduleScreen appointment={{ id: appointment.id, title: appointment.title, serviceId: details.serviceId, date: appointment.date, time: details.startTime }} />;
};

export { generateStaticParams };
export default ReschedulePage;
