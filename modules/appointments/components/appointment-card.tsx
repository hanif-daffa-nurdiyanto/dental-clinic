import { PortalButton } from "@/modules/portal";
import Link from "next/link";
import { Badge, Button } from "@/shared/ui";
import { appointmentDate, statusLabels, statusTones, type Appointment } from "../data/appointments-data";
import { AppointmentIcon } from "./appointment-icon";

type AppointmentCardProps = { appointment: Appointment; onOpen: (appointment: Appointment) => void; live?: boolean };

const AppointmentCard = ({ appointment, onOpen, live = false }: AppointmentCardProps) => (
  <article id={appointment.id} className="flex scroll-mt-25 flex-wrap items-center gap-5 rounded-[18px] border border-line bg-surface px-5 py-4.5">
    <div className={`flex h-16 w-15 shrink-0 flex-col items-center justify-center rounded-[14px] ${appointment.status === "upcoming" ? "bg-brand-subtle" : "bg-app"}`}>
      <span className={`text-overline uppercase ${appointment.status === "upcoming" ? "text-brand-foreground" : "text-tertiary"}`}>{appointmentDate(appointment.date, { month: "short" })}</span>
      <span className={`text-[22px] leading-[30px] font-semibold tracking-[-0.01em] ${appointment.status === "cancelled" ? "text-tertiary" : "text-foreground"}`}>{appointmentDate(appointment.date, { day: "numeric" })}</span>
    </div>
    <div className="min-w-0 flex-1">
      <Link href={`/my-appointments/${appointment.id}`} className={`text-left text-title hover:underline ${appointment.status === "cancelled" ? "text-secondary" : "text-foreground"}`}>{appointment.title}</Link>
      <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-body-s text-secondary">
        {appointment.time && <p className="flex items-center gap-1.5"><AppointmentIcon name="clock" />{appointmentDate(appointment.date, { weekday: "short" })} · {appointment.time}</p>}
        {appointment.dentist && <p className="flex items-center gap-1.5"><AppointmentIcon name="dentist" />{appointment.dentist}</p>}
      </div>
    </div>
    <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:gap-5">
      <Badge tone={statusTones[appointment.status]}>{statusLabels[appointment.status]}</Badge>
      {!live && appointment.status === "upcoming" && <PortalButton action="reschedule" size="sm" variant="secondary">Reschedule</PortalButton>}
      {!live && appointment.status === "completed" && (appointment.id === "filling-may-2026" ? <Link href="/dental-record/filling-may-2026" className="inline-flex h-8 items-center justify-center rounded-control-sm bg-brand-subtle px-3 text-button-s text-brand-foreground hover:bg-brand-muted">View record</Link> : <Button size="sm" variant="soft" onClick={() => onOpen(appointment)}>View record</Button>)}
      {live && <Link href={`/my-appointments/${appointment.id}`} className="inline-flex h-8 items-center rounded-control-sm border border-line px-3 text-button-s hover:bg-subtle">View details</Link>}
      {appointment.status === "cancelled" && <PortalButton action="booking" size="sm" variant="soft">Book again</PortalButton>}
      <Link href={`/my-appointments/${appointment.id}`} aria-label={`View ${appointment.title}, ${appointmentDate(appointment.date, { day: "numeric", month: "long", year: "numeric" })}`} className="ml-auto rounded-control-sm py-1 focus-visible:shadow-focus"><AppointmentIcon name="chevron" /></Link>
    </div>
  </article>
);

export { AppointmentCard };
