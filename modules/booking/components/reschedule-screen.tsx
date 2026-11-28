"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PortalShell } from "@/modules/portal";
import { Button } from "@/shared/ui";
import { dateKey, formatDate, formatTime, isAvailableDate, parseDate, shortDate, timeRange, type ServiceId } from "../data/booking-data";
import { useBooking } from "../hooks/use-booking";
import { BookingSelect } from "./booking-select";

type RescheduleAppointment = {
  id: string;
  title: string;
  serviceId: ServiceId;
  date: string;
  time: string;
};

type ReschedulePreview = { service: string; date: string; time: string; dentist: string };

const RescheduleScreen = ({ appointment }: { appointment: RescheduleAppointment }) => {
  const booking = useBooking({ serviceId: appointment.serviceId, date: dateKey(nextAvailableDate(appointment.date)), time: appointment.time });
  const [preview, setPreview] = useState<ReschedulePreview | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const detailHref = `/my-appointments/${appointment.id}`;
  const unchanged = booking.date === appointment.date && booking.time === appointment.time && booking.service.id === appointment.serviceId && booking.dentist === "Any available dentist";
  const subtitle = `Moving ${appointment.title} from ${formatDate(appointment.date, { weekday: "short", day: "numeric", month: "short" })}, ${formatTime(appointment.time)}. Pick a new day and time.`;

  useEffect(() => { if (preview) dialog.current?.showModal(); }, [preview]);

  const confirmPreview = () => {
    if (!booking.time || unchanged) return;
    setPreview({ service: booking.service.name, date: booking.date, time: timeRange(booking.time, booking.service.duration), dentist: booking.dentist });
  };

  return (
    <PortalShell active="appointments" title="Reschedule appointment" subtitle={subtitle} showBookingAction={false}>
      <main id="main-content"><BookingSelect booking={booking} title="Reschedule appointment" currentBookingDate={appointment.date} submitLabel="Confirm new time" submitDisabled={unchanged} onSubmit={confirmPreview} /></main>
      <dialog ref={dialog} onClose={() => setPreview(null)} aria-labelledby="reschedule-preview-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-lg space-y-5 rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/50">
        <h2 id="reschedule-preview-title" className="text-heading-3">New time preview</h2>
        {preview && <><p className="text-title">{preview.service}</p><dl className="space-y-3"><div><dt className="text-caption text-tertiary">Current appointment</dt><dd>{shortDate(appointment.date)} · {formatTime(appointment.time)}</dd></div><div><dt className="text-caption text-tertiary">Your new choice</dt><dd>{shortDate(preview.date)} · {preview.time}</dd></div><div><dt className="text-caption text-tertiary">Preferred dentist</dt><dd>{preview.dentist}</dd></div></dl></>}
        <p role="status" className="text-body-s text-secondary">Preview only. No clinic appointment has been changed and no email has been sent.</p>
        <div className="flex flex-wrap gap-3"><Link href={detailHref} className="inline-flex h-10 items-center rounded-control bg-brand px-4 text-button-m text-on-brand">Back to appointment</Link><Button variant="secondary" onClick={() => dialog.current?.close()}>Keep editing</Button></div>
      </dialog>
    </PortalShell>
  );
};

const nextAvailableDate = (current: string) => {
  const date = parseDate(current);
  date.setUTCDate(date.getUTCDate() + 2);
  while (!isAvailableDate(dateKey(date))) date.setUTCDate(date.getUTCDate() + 1);
  return date;
};

export { RescheduleScreen };
export type { RescheduleAppointment };
