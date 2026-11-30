import Link from "next/link";
import { useRef } from "react";
import { Badge, Button } from "@/shared/ui";
import type { BookingState } from "../hooks/use-booking";
import { downloadAppointmentCalendar } from "@/shared/lib/download-appointment-calendar";
import { BookingIcon, type BookingIconName } from "./booking-icon";
import { BookingSuccessMark } from "./booking-success-mark";

const BookingConfirmation = ({ booking }: { booking: BookingState }) => {
  const details = useRef<HTMLDialogElement>(null);
  const record = booking.receipt;
  if (!record) return <p role="status" className="p-6">Loading saved appointment…</p>;
  const date = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: record.timezone }).format(new Date(record.startsAt));
  const time = (value: string) => new Intl.DateTimeFormat("en-US", { timeZone: record.timezone, hour: "numeric", minute: "2-digit" }).format(new Date(value));
  const range = `${time(record.startsAt)} – ${time(record.endsAt)}`;
  const amount = new Intl.NumberFormat("en-PH", { style: "currency", currency: record.currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format((record.estimatedCostMinor ?? 0) / 100);
  const price = record.priceType === "FREE" ? "free" : record.priceType === "QUOTE" ? "To be confirmed" : `${record.priceType === "FROM" ? "from " : ""}${amount}`;
  const facts: { title: string; value: string; icon: BookingIconName }[] = [{ title: "Dentist", value: record.dentistName, icon: "fact-dentist" }, { title: "Where", value: record.clinicName, icon: "fact-location" }, { title: "Booking ref", value: record.reference, icon: "fact-reference" }];
  return <div className="flex flex-col items-center gap-7 px-4 py-12 sm:px-6 xl:px-10">
    <BookingSuccessMark />
    <div className="space-y-2 text-center"><h1 className="font-editorial text-[40px] tracking-[-0.015em] sm:text-hero">{record.status === "CONFIRMED" ? `You’re booked, ${record.patientFirstName}.` : "Your appointment record"}</h1><p className="text-body-l text-secondary">Your appointment is saved. No charge has been made.</p></div>
    <section aria-label="Booking confirmation" className="w-full max-w-180 space-y-5 rounded-card border border-line bg-surface p-5 shadow-card sm:p-7">
      <div className="flex flex-wrap items-center gap-5"><div className="flex h-21 w-19 shrink-0 flex-col items-center justify-center rounded-[18px] bg-brand"><span className="text-overline text-inverse-secondary uppercase">{date({ month: "short" })}</span><span className="text-number-l text-on-brand">{date({ day: "numeric" })}</span></div><div className="min-w-0 flex-1 space-y-1"><h2 className="text-[22px] leading-7.5 font-semibold">{record.serviceName}</h2><p className="text-body-l text-secondary">{date({ weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {range}</p></div><Badge tone="brand">{record.status === "CONFIRMED" ? "Confirmed" : record.status}</Badge></div>
      <dl className="grid gap-3 sm:grid-cols-3">{facts.map((fact) => <div key={fact.title} className="min-w-0 space-y-1 rounded-[14px] bg-subtle px-4 py-3.5"><dt className="flex items-center gap-1.5 text-caption text-tertiary"><BookingIcon name={fact.icon} />{fact.title}</dt><dd className="wrap-break-word font-medium">{fact.value}</dd></div>)}</dl>
      <p className="text-secondary">Estimated cost: <strong className="text-foreground">{price}</strong></p>
      <div className="grid gap-3 sm:grid-cols-2"><Button size="lg" onClick={() => details.current?.showModal()}>View appointment</Button><Button variant="secondary" size="lg" disabled={record.status !== "CONFIRMED"} onClick={() => downloadAppointmentCalendar(record)}><BookingIcon name="add-calendar" />Add to calendar</Button></div>
    </section>
    <section className="w-full max-w-180 space-y-3 rounded-card border border-line bg-surface p-6"><h2 className="text-heading-3">Before your visit</h2><p>Arrive 10 minutes early with a valid ID.</p><p className="text-secondary">Your reminder preferences are saved. No email or SMS has been sent by this booking.</p></section>
    <Link href="/" className="text-label-m text-brand-foreground hover:underline">Back to home</Link>
    <dialog ref={details} aria-labelledby="booking-details-title" className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-card border border-line bg-surface p-7 backdrop:bg-inverse/40"><h2 id="booking-details-title" className="text-heading-3">{record.serviceName}</h2><p>{date({ weekday: "long", day: "numeric", month: "long", year: "numeric" })}<br />{range}<br />{record.dentistName}</p><p className="wrap-break-word">Reference: {record.reference}</p>{record.notes && <p className="whitespace-pre-wrap text-secondary">{record.notes}</p>}<Button variant="secondary" onClick={() => details.current?.close()}>Close</Button></dialog>
  </div>;
};

export { BookingConfirmation };
