import { useEffect, useRef } from "react";
import { Badge, Button } from "@/shared/ui";
import { PortalButton } from "@/modules/portal";
import { appointmentDate, statusLabels, statusTones, type Appointment } from "../data/appointments-data";

const AppointmentDetails = ({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog ref={dialog} aria-labelledby="appointment-details-title" onClose={onClose} className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-lg space-y-5 rounded-card border border-line bg-surface p-7 text-foreground backdrop:bg-inverse/40">
      <div className="space-y-3"><Badge tone={statusTones[appointment.status]}>{statusLabels[appointment.status]}</Badge><h2 id="appointment-details-title" className="text-heading-3">{appointment.title}</h2></div>
      <dl className="space-y-3"><div><dt className="text-caption text-tertiary">Date and time</dt><dd>{appointmentDate(appointment.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{appointment.time && ` · ${appointment.time}`}</dd></div>{appointment.dentist && <div><dt className="text-caption text-tertiary">Dentist</dt><dd>{appointment.dentist}</dd></div>}<div><dt className="text-caption text-tertiary">Clinic</dt><dd>ToothTrackr Dental Clinic<br /><span className="text-body-s text-secondary">2F Arcadia Building, Katipunan Ave, Quezon City</span></dd></div></dl>
      <div className="flex flex-wrap gap-3">{appointment.status === "upcoming" && <PortalButton action="reschedule" variant="secondary">Reschedule</PortalButton>}{appointment.status === "cancelled" && <PortalButton action="booking">Book again</PortalButton>}<Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button></div>
    </dialog>
  );
};

export { AppointmentDetails };
