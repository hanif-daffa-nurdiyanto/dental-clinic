"use client";

import Link from "next/link";
import { useState } from "react";
import type { z } from "zod";
import { useRouter } from "next/navigation";
import { PortalShell } from "@/modules/portal";
import { Button } from "@/shared/ui";
import type { AppointmentDetail } from "@/modules/appointments/contracts";
import { useRescheduleAppointment } from "@/modules/appointments/hooks/use-reschedule-appointment";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import type { catalogSchema } from "../contracts";
import { useLiveBooking } from "../hooks/use-live-booking";
import { BookingSelect } from "./booking-select";

type RescheduleProps = { appointment: AppointmentDetail; catalog: z.infer<typeof catalogSchema> };
const RescheduleForm = ({ appointment, catalog }: RescheduleProps) => {
  const scope = useQueryScope(); const identity = usePortalIdentity(); const router = useRouter();
  const [done, setDone] = useState<AppointmentDetail | null>(null);
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: appointment.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(appointment.startsAt));
  const booking = useLiveBooking(catalog, { appointmentId: appointment.id, initial: { serviceId: appointment.serviceId, date: localDate, time: null, dentist: appointment.dentistId } });
  const mutation = useRescheduleAppointment(appointment, scope ? queryKeys.resource(scope, identity?.patient?.id ?? "self", "appointment", { id: appointment.id }) : ["anonymous", "appointment"]);
  const startsAt = booking.slots.find((slot) => slot.value === booking.time)?.startsAt;
  const unchanged = startsAt === appointment.startsAt && booking.dentistValue === appointment.dentistId;
  const submit = async () => {
    if (!startsAt && !mutation.uncertain) return;
    try { setDone(await mutation.submit(startsAt ?? appointment.startsAt, booking.dentistValue || null)); } catch { /* Keep the old schedule visible until the server confirms. */ }
  };
  if (done) return <section className="mx-4 my-7 space-y-4 rounded-card border border-line bg-surface p-6 sm:mx-6"><h1 className="font-editorial text-heading-2">Appointment rescheduled</h1><p>{new Intl.DateTimeFormat("en-GB", { timeZone: done.timezone, dateStyle: "full", timeStyle: "short" }).format(new Date(done.startsAt))} · {done.dentistName}</p><p className="text-secondary">Booking reference: {done.reference}</p><Button onClick={() => { router.push(`/my-appointments/${done.id}`); router.refresh(); }}>View appointment</Button></section>;
  return <><div className="px-4 pt-6 sm:px-6 xl:px-10"><p className="text-body-s text-secondary">Your service, duration and price stay the same. The current time is kept until your change is confirmed. Times shown in {appointment.timezone}.</p>{mutation.error && <p role="alert" className="mt-3 text-danger-foreground">{mutation.error}</p>}{mutation.error && !mutation.uncertain && <Button variant="secondary" className="mt-3" onClick={() => router.refresh()}>Refresh appointment details</Button>}{mutation.uncertain && <div className="mt-3 space-y-3"><p role="status">The result is not confirmed. Retry the same request safely.</p><Button disabled={mutation.pending} onClick={() => void submit()}>{mutation.pending ? "Saving…" : "Retry reschedule"}</Button></div>}</div><fieldset disabled={mutation.pending || mutation.uncertain} className="min-w-0 disabled:opacity-60"><BookingSelect booking={booking} title="Reschedule appointment" currentBookingDate={localDate} submitLabel={mutation.pending ? "Saving…" : "Confirm new time"} submitDisabled={!startsAt || unchanged || mutation.pending || mutation.uncertain} onSubmit={() => void submit()} /></fieldset></>;
};

const RescheduleScreen = ({ appointment, catalog }: RescheduleProps) => {
  const service = catalog.services.find((row) => row.id === appointment.serviceId);
  const eligible = appointment.status === "CONFIRMED" && appointment.asOf < appointment.cancellationDeadline && appointment.asOf < appointment.startsAt;
  const fixedCatalog = { ...catalog, services: service ? [{ ...service, name: appointment.serviceName, durationMinutes: appointment.durationMinutes, priceType: appointment.priceType, priceMinor: appointment.estimatedCostMinor, currency: appointment.currency }] : [] };
  const oldTime = new Intl.DateTimeFormat("en-GB", { timeZone: appointment.timezone, dateStyle: "long", timeStyle: "short" }).format(new Date(appointment.startsAt));
  return <PortalShell active="appointments" title="Reschedule appointment" subtitle={`Moving ${appointment.serviceName} from ${oldTime}`} showBookingAction={false}><main id="main-content"><div className="px-4 pt-6 sm:px-6 xl:px-10"><Link href={`/my-appointments/${appointment.id}`} className="text-brand-foreground">Back to appointment</Link></div>{eligible && service ? <RescheduleForm appointment={appointment} catalog={fixedCatalog} /> : <section className="m-6 rounded-card border border-line bg-surface p-6"><h1 className="text-heading-2">Online rescheduling is unavailable</h1><p className="mt-3 text-secondary">This visit cannot be changed online. Please contact the clinic.</p></section>}</main></PortalShell>;
};

export { RescheduleScreen };
