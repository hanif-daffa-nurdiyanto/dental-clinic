import Link from "next/link";
import { useRef } from "react";
import { Badge, Button } from "@/shared/ui";
import { formatDate, timeRange } from "../data/booking-data";
import type { BookingState } from "../hooks/use-booking";
import { downloadCalendar } from "@/shared/lib/download-calendar";
import { BookingIcon, type BookingIconName } from "./booking-icon";
import { BookingSuccessMark } from "./booking-success-mark";

const nextSteps = [
  { title: "The day before", description: "We email you a reminder with directions." },
  { title: "On the day", description: "Arrive 10 minutes early with a valid ID." },
  { title: "Afterwards", description: "Your visit summary appears in your dental record." },
] as const;

const BookingConfirmation = ({ booking }: { booking: BookingState }) => {
  const details = useRef<HTMLDialogElement>(null);
  const facts: { title: string; value: string; icon: BookingIconName }[] = [
    { title: "Dentist", value: booking.dentist === "Any available dentist" ? "To be assigned" : booking.dentist, icon: "fact-dentist" },
    { title: "Where", value: "2F Arcadia Bldg, Katipunan", icon: "fact-location" },
    { title: "Booking ref", value: `PREVIEW-${booking.date.replaceAll("-", "")}`, icon: "fact-reference" },
  ];

  return (
    <div className="flex flex-col items-center gap-7 px-4 py-12 sm:px-6 xl:px-10">
      <BookingSuccessMark />
      <div className="space-y-2 text-center"><h1 className="font-editorial text-[40px] leading-[46px] tracking-[-0.015em] sm:text-hero">You’re booked, Andrea.</h1><p className="text-body-l text-secondary">Preview only — no appointment has been booked or email sent.</p></div>
      <section aria-label="Booking confirmation" className="w-full max-w-180 space-y-5 rounded-card border border-line bg-surface p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-center gap-5"><div className="flex h-21 w-19 shrink-0 flex-col items-center justify-center rounded-[18px] bg-brand"><span className="text-overline text-inverse-secondary uppercase">{formatDate(booking.date, { month: "short" })}</span><span className="text-number-l text-on-brand">{formatDate(booking.date, { day: "numeric" })}</span></div><div className="min-w-0 flex-1 space-y-1"><h2 className="text-[22px] leading-[30px] font-semibold tracking-[-0.01em]">{booking.service.name}</h2><p className="text-body-l text-secondary">{formatDate(booking.date, { weekday: "long" })} · {timeRange(booking.time, booking.service.duration)}</p></div><Badge tone="brand">Confirmed</Badge></div>
        <dl className="grid gap-3 sm:grid-cols-3">{facts.map((fact) => <div key={fact.title} className="space-y-1 rounded-[14px] bg-subtle px-4 py-3.5"><dt className="flex items-center gap-1.5 text-caption text-tertiary"><BookingIcon name={fact.icon} />{fact.title}</dt><dd className="break-words font-medium">{fact.value}</dd></div>)}</dl>
        <div className="grid gap-3 sm:grid-cols-2"><Button size="lg" onClick={() => details.current?.showModal()}>View appointment</Button><Button variant="secondary" size="lg" onClick={() => booking.time && downloadCalendar({ date: booking.date, time: booking.time, duration: booking.service.duration, service: booking.service.name })}><BookingIcon name="add-calendar" />Add to calendar</Button></div>
      </section>
      <section aria-labelledby="next-steps-title" className="w-full max-w-180 space-y-3"><h2 id="next-steps-title" className="text-overline text-tertiary">WHAT HAPPENS NEXT</h2><div className="grid gap-3 sm:grid-cols-3">{nextSteps.map((step, index) => <div key={step.title} className="space-y-1.5 rounded-tile border border-line bg-surface px-4.5 py-4"><p className="text-number-l text-brand-foreground">{index + 1}</p><h3 className="font-medium">{step.title}</h3><p className="text-body-s text-secondary">{step.description}</p></div>)}</div></section>
      <Link href="/" className="text-label-m text-brand-foreground hover:underline">Back to home</Link>
      <dialog ref={details} aria-labelledby="booking-details-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md space-y-4 rounded-card border border-line bg-surface p-7 backdrop:bg-inverse/40"><h2 id="booking-details-title" className="text-heading-3">{booking.service.name}</h2><p>{formatDate(booking.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}<br />{timeRange(booking.time, booking.service.duration)}<br />{booking.dentist}</p>{booking.notes && <p className="whitespace-pre-wrap text-secondary">{booking.notes}</p>}<p className="text-caption text-tertiary">Preview only. This appointment has not been submitted to the clinic.</p><Button variant="secondary" onClick={() => details.current?.close()}>Close</Button></dialog>
    </div>
  );
};

export { BookingConfirmation };
