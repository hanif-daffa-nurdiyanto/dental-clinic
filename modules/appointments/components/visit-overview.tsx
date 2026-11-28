import { Avatar } from "@/shared/ui";
import { appointmentDate, type Appointment } from "../data/appointments-data";
import type { VisitDetail } from "../data/appointment-detail-data";
import { VisitIcon, type VisitIconName } from "./visit-icon";

const VisitOverview = ({ appointment, details }: { appointment: Appointment; details?: VisitDetail }) => {
  const rows: { label: string; title: string; description?: string; icon: VisitIconName }[] = details ? [
    { label: "Where", title: details.location, description: details.address, icon: "location" },
    { label: "How long", title: `About ${details.duration} minutes`, description: "Please arrive 10 minutes early", icon: "duration" },
    { label: "Estimated cost", title: details.cost, description: "Pay at the clinic after your visit", icon: "cost" },
    { label: "Booking reference", title: details.reference, description: details.bookedOn, icon: "reference" },
  ] : [{ label: "Date and time", title: appointmentDate(appointment.date, { day: "numeric", month: "long", year: "numeric" }), description: appointment.time ?? undefined, icon: "duration" }];

  return (
    <section aria-labelledby="visit-overview-title" className="rounded-card border border-line bg-surface p-5 sm:p-7">
      <h2 id="visit-overview-title" className="pb-2 text-heading-3">Visit details</h2>
      {appointment.dentist && <div className="flex flex-wrap items-center gap-3.5 border-b border-line-subtle py-3.5"><Avatar size="lg" initials={details?.dentistInitials ?? appointment.dentist.split(" ").slice(1).map((part) => part[0]).join("")} /><div className="min-w-0 flex-1 space-y-0.5"><h3 className="text-body-l font-medium">{details?.dentistTitle ?? appointment.dentist}</h3>{details && <p className="text-body-s text-secondary">{details.dentistDescription}</p>}</div>{details && <p className="w-full pl-17.5 text-caption text-tertiary sm:w-auto sm:pl-0">Your regular dentist</p>}</div>}
      <dl className="divide-y divide-line-subtle">{rows.map((row) => <div key={row.label} className="flex items-center gap-4 py-3.5"><span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle"><VisitIcon name={row.icon} /></span><div className="min-w-0 space-y-0.5"><dt className="text-caption text-tertiary">{row.label}</dt><dd className="text-body-l font-medium">{row.title}</dd>{row.description && <dd className="text-body-s text-secondary">{row.description}</dd>}</div></div>)}</dl>
    </section>
  );
};

export { VisitOverview };
