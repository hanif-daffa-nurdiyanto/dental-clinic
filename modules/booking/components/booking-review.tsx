import Image from "next/image";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { Textarea, Toggle } from "@/shared/ui";
import { formatDate, shortDate, formatTime, timeRange } from "../data/booking-data";
import type { BookingState } from "../hooks/use-booking";
import { BookingIcon, type BookingIconName } from "./booking-icon";

const BookingReview = ({ booking }: { booking: BookingState }) => {
  const identity = usePortalIdentity();
  const date = formatDate(booking.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const startsAt = booking.slots.find((slot) => slot.value === booking.time)?.startsAt ?? `${booking.date}T${booking.time ?? "12:00"}:00+08:00`;
  const deadline = new Date(new Date(startsAt).getTime() - booking.cancellationNoticeMinutes * 60_000);
  const locked = booking.confirmPending || booking.confirmUncertain;
  const rows: { label: string; title: string; description: string; icon: BookingIconName; edit: boolean }[] = [
    { label: "Service", title: booking.service.name, description: `${booking.service.duration} minutes`, icon: booking.service.id === "cleaning" ? "review-service" : booking.service.icon, edit: true },
    { label: "Date and time", title: date, description: timeRange(booking.time, booking.service.duration), icon: "review-date", edit: true },
    { label: "Dentist", title: booking.dentist, description: booking.dentist === "Any available dentist" ? "A dentist will be assigned when you confirm" : "Your preferred dentist", icon: "review-dentist", edit: true },
    { label: "Where", title: booking.clinicName, description: "2F Arcadia Building, Katipunan Ave, Quezon City", icon: "review-location", edit: false },
  ];

  return (
    <div className="space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10">
      <button type="button" disabled={locked} onClick={() => booking.setStage("select")} className="inline-flex items-center gap-1.5 text-label-m text-brand-foreground hover:underline"><BookingIcon name="back" />Change service, date or time</button>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-card border border-line bg-surface p-5 sm:p-8">
            <div className="space-y-1 pb-3"><h1 className="font-editorial text-heading-2">Review your visit</h1><p className="text-secondary">Nothing is booked until you confirm.</p></div>
            <dl>{rows.map((row) => <div key={row.label} className="flex items-center gap-4 border-b border-line-subtle py-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-brand-subtle"><BookingIcon name={row.icon} /></span><div className="min-w-0 flex-1 space-y-0.5"><dt className="text-caption text-tertiary">{row.label}</dt><dd className="text-body-l font-medium">{row.title}</dd><dd className="text-body-s text-secondary">{row.description}</dd></div>{row.edit && <button type="button" aria-label={`Edit ${row.label.toLowerCase()}`} disabled={locked} onClick={() => booking.setStage("select")} className="shrink-0 text-label-m text-brand-foreground hover:underline">Edit</button>}</div>)}</dl>
            <div className="pt-5"><Textarea label="Anything your dentist should know? (optional)" disabled={locked} value={booking.notes} onChange={(event) => booking.setNotes(event.target.value)} placeholder="e.g. a sensitive tooth, or that you feel nervous about visits" maxLength={2000} /></div>
          </section>
          <section className="space-y-1 rounded-card border border-line bg-surface p-6"><h2 className="text-heading-3">Reminders</h2><div className="flex items-center gap-3 py-2.5"><div className="min-w-0 flex-1"><p className="font-medium">Email the day before</p><p className="break-all text-caption text-tertiary">{identity?.user.email ?? "Your account email"}</p></div><Toggle label="Email the day before" disabled={locked} checked={booking.emailReminder} onChange={(value) => { if (!locked) booking.setEmailReminder(value); }} /></div><div className="flex items-center gap-3 py-2.5"><div className="min-w-0 flex-1"><p className="font-medium">Text message 2 hours before</p><p className="text-caption text-tertiary">{identity?.patient?.mobile ?? "No saved mobile number"}</p></div><Toggle label="Text message 2 hours before" disabled={locked} checked={booking.smsReminder} onChange={(value) => { if (!locked) booking.setSmsReminder(value); }} /></div></section>
        </div>
        <aside className="min-w-0 space-y-4 xl:sticky xl:top-25 xl:max-h-[calc(100dvh-7.25rem)] xl:overflow-y-auto">
          <section className="relative isolate space-y-5 overflow-hidden rounded-3xl bg-inverse p-7 text-on-inverse">
            <Image src="/booking/summary-arc.svg" width={360} height={360} alt="" aria-hidden="true" className="pointer-events-none absolute -top-50 left-45 -z-10 max-w-none" />
            <h2 className="text-overline text-inverse-secondary">YOUR VISIT</h2>
            <div className="space-y-1"><p className="font-editorial text-[36px] leading-10.5 tracking-[-0.01em]">{shortDate(booking.date)}</p><p className="text-body-l text-inverse-secondary">{booking.time && formatTime(booking.time)} · {booking.service.name}</p></div>
            <hr className="border-line-brand/60" />
            <dl className="space-y-5"><div className="flex justify-between gap-4"><dt className="text-inverse-secondary">Estimated cost</dt><dd className="text-right font-medium">{booking.service.price}</dd></div><div className="flex justify-between gap-4"><dt className="text-inverse-secondary">Pay</dt><dd className="text-right font-medium">At the clinic, after your visit</dd></div></dl>
            <button type="button" disabled={booking.confirmPending || (!booking.time && !booking.confirmUncertain)} onClick={booking.confirmBooking ?? (() => booking.setStage("confirmed"))} className="flex h-13 w-full items-center justify-center gap-2 rounded-control bg-accent text-button-m text-on-accent">{booking.confirmPending ? "Confirming…" : booking.confirmUncertain ? "Retry confirmation" : "Confirm booking"}<BookingIcon name="confirm-check" /></button>
            <p className="text-center text-caption text-inverse-secondary">You won’t be charged now.</p>
          </section>
          <div className="flex items-start gap-2.5 rounded-tile border border-line bg-surface px-4.5 py-4 text-body-s text-secondary"><BookingIcon name="policy-info" /><p>Free to cancel or reschedule until {new Intl.DateTimeFormat("en-GB", { timeZone: booking.timezone, weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(deadline)}.</p></div>
          {booking.confirmError && <p role="alert" className="rounded-control border border-line-danger p-3 text-danger-foreground">{booking.confirmError}{booking.confirmUncertain && " Retry this same confirmation before editing your choices."}</p>}
          <p className="text-caption text-tertiary">Confirm saves your appointment. Payment is made at the clinic. Email and SMS are not sent by this booking.</p>
        </aside>
      </div>
    </div>
  );
};

export { BookingReview };
