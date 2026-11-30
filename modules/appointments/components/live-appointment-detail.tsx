"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PortalShell } from "@/modules/portal";
import { Badge, Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { fetchApi } from "@/shared/api/fetch-api";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { downloadAppointmentCalendar } from "@/shared/lib/download-appointment-calendar";
import { appointmentDetailSchema, type AppointmentDetail } from "../contracts";
import { appointmentView } from "../utils/appointment-view";
import { statusLabels, statusTones } from "../data/appointments-data";
import { AppointmentCancellation } from "./appointment-cancellation";
import { VisitIcon } from "./visit-icon";

const eventLabels = { CREATED: "Booked", RESCHEDULED: "Rescheduled", CANCELLED: "Cancelled", COMPLETED: "Completed", NO_SHOW: "No-show" };
const LiveAppointmentDetail = ({ initial }: { initial: AppointmentDetail }) => {
  const scope = useQueryScope(); const identity = usePortalIdentity();
  const detailKey = scope ? queryKeys.resource(scope, identity?.patient?.id ?? "self", "appointment", { id: initial.id }) : ["anonymous", "appointment"];
  const query = useQuery({ queryKey: detailKey, queryFn: ({ signal }) => fetchApi(`/api/appointments/${encodeURIComponent(initial.id)}`, { schema: appointmentDetailSchema, signal }), enabled: Boolean(scope), initialData: scope ? initial : undefined, staleTime: 30_000 });
  const row = query.data ?? initial;
  const format = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: row.timezone }).format(new Date(value));
  const appointment = appointmentView(row, row.asOf);
  const amount = new Intl.NumberFormat("en-PH", { style: "currency", currency: row.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format((row.estimatedCostMinor ?? 0) / 100);
  const price = row.priceType === "FREE" ? "free" : row.priceType === "QUOTE" ? "To be confirmed" : `${row.priceType === "FROM" ? "from " : ""}${amount}`;
  return <PortalShell active="appointments" title="My appointments" subtitle="Appointment details"><main id="main-content" className="space-y-6 px-4 pt-7 pb-24 sm:px-6 xl:px-10">
    <Link href="/my-appointments" className="inline-flex items-center gap-2 text-label-m text-brand-foreground"><VisitIcon name="back" />All appointments</Link>
    {query.isError && <p role="alert" className="rounded-control border border-line-danger p-3 text-danger-foreground">Could not refresh this appointment. Showing the last loaded details.</p>}
    {row.cancelledAt && <p role="status" className="rounded-control border border-line bg-subtle p-3 text-secondary">Cancelled on {format(row.cancelledAt, { dateStyle: "long", timeStyle: "short" })}.</p>}
    <section className="flex flex-wrap items-center gap-5 rounded-card border border-line bg-surface p-6"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-3"><h1 className="font-editorial text-[36px] leading-[42px]">{row.serviceName}</h1><Badge tone={statusTones[appointment.status]}>{statusLabels[appointment.status]}</Badge></div><p className="mt-2 text-body-l text-secondary">{format(row.startsAt, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {format(row.startsAt, { hour: "numeric", minute: "2-digit" })} – {format(row.endsAt, { hour: "numeric", minute: "2-digit" })}</p><p className="mt-1 text-caption text-tertiary">{row.timezone}</p></div>{row.status === "CONFIRMED" && <Button variant="secondary" onClick={() => downloadAppointmentCalendar(row)}><VisitIcon name="calendar" />Add to calendar</Button>}{row.status === "CANCELLED" && <Link href="/book-appointment" className="rounded-control bg-brand px-4 py-3 text-on-brand">Book again</Link>}</section>
    {row.visitId && <Link href={`/dental-record/${row.visitId}`} className="inline-flex rounded-control bg-brand px-4 py-3 text-on-brand">View visit summary</Link>}
    <div className="grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_360px]"><section className="min-w-0 rounded-card border border-line bg-surface p-6"><h2 className="text-heading-3">Visit details</h2><dl className="mt-3 divide-y divide-line-subtle">{[{ label: "Dentist", value: row.dentistName }, { label: "Where", value: row.clinicName }, { label: "How long", value: `${row.durationMinutes} minutes` }, { label: "Estimated cost", value: price }, { label: "Booking reference", value: row.reference }, { label: "Booked on", value: format(row.createdAt, { dateStyle: "long", timeStyle: "short" }) }, { label: "Change/cancel cutoff", value: format(row.cancellationDeadline, { dateStyle: "long", timeStyle: "short" }) }, { label: "Email reminder", value: row.emailReminder ? "Requested" : "Not requested" }, { label: "SMS reminder", value: row.smsReminder ? "Requested" : "Not requested" }].map((item) => <div key={item.label} className="py-3"><dt className="text-caption text-tertiary">{item.label}</dt><dd className="mt-1 wrap-break-word text-body-l">{item.value}</dd></div>)}</dl>{row.notes && <section className="mt-4"><h3 className="text-title">Your notes</h3><p className="mt-2 whitespace-pre-wrap wrap-break-word text-secondary">{row.notes}</p></section>}{row.cancellationReason && <p className="mt-4 text-secondary">Cancellation reason: {row.cancellationReason}</p>}</section>
    <aside className="rounded-card border border-line bg-surface p-6"><h2 className="text-heading-3">Status history</h2><ol className="mt-4 space-y-4">{row.events.map((event) => <li key={event.version}><h3 className="font-medium">{eventLabels[event.type]}</h3><p className="text-caption text-tertiary">{format(event.createdAt, { dateStyle: "medium", timeStyle: "short" })}</p>{event.reason && <p className="text-body-s text-secondary">{event.reason}</p>}</li>)}</ol><AppointmentCancellation row={row} queryKey={detailKey} /></aside></div>
  </main></PortalShell>;
};

export { LiveAppointmentDetail };
