import Link from "next/link";
import { Badge } from "@/shared/ui";
import { PortalButton } from "@/modules/portal";
import { appointmentDate, statusLabels, statusTones, type Appointment } from "../data/appointments-data";
import type { VisitDetail } from "../data/appointment-detail-data";
import { VisitIcon } from "./visit-icon";
import { VisitCalendarButton } from "./visit-calendar-button";

const VisitHeader = ({ appointment, details }: { appointment: Appointment; details?: VisitDetail }) => (
  <section aria-labelledby="visit-title" className="flex flex-wrap items-center gap-4 rounded-[24px] border border-line bg-surface p-5 sm:gap-6 sm:p-7">
    <div className="flex h-21 w-19 shrink-0 flex-col items-center justify-center rounded-card bg-brand text-on-brand sm:h-25 sm:w-23"><span className="text-overline text-inverse-secondary uppercase">{appointmentDate(appointment.date, { month: "short" })}</span><span className="text-[40px] leading-[44px] font-bold tracking-[-0.015em]">{appointmentDate(appointment.date, { day: "numeric" })}</span></div>
    <div className="min-w-0 flex-1 space-y-1.5"><div className="flex flex-wrap items-center gap-3"><h1 id="visit-title" className="font-editorial text-[32px] leading-[38px] tracking-[-0.01em] sm:text-[36px] sm:leading-[42px]">{appointment.title}</h1><Badge tone={statusTones[appointment.status]}>{statusLabels[appointment.status]}</Badge></div><p className="text-body-l text-secondary">{appointmentDate(appointment.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}{(details?.timeRange || appointment.time) && ` · ${details?.timeRange ?? appointment.time}`}</p>{details && <p className="text-body-s text-brand-foreground">{details.relativeDate}</p>}</div>
    {details && <div className="grid w-full gap-2 sm:flex sm:w-auto"><VisitCalendarButton appointment={appointment} details={details} /><PortalButton action="reschedule"><VisitIcon name="reschedule" />Reschedule</PortalButton></div>}
    {appointment.id === "filling-may-2026" && <Link href="/dental-record/filling-may-2026" className="inline-flex h-10 items-center justify-center rounded-control bg-brand px-4 text-button-m text-on-brand">View visit summary</Link>}
    {appointment.status === "cancelled" && <PortalButton action="booking">Book again</PortalButton>}
  </section>
);

export { VisitHeader };
