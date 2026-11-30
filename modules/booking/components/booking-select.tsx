import { shortDate, timeRange } from "../data/booking-data";
import type { BookingState } from "../hooks/use-booking";
import { BookingCalendar } from "./booking-calendar";
import { BookingIcon } from "./booking-icon";
import { ServicePicker } from "./service-picker";
import { StepHeading } from "./step-heading";
import { TimePicker } from "./time-picker";

type BookingSelectProps = {
  booking: BookingState;
  title?: string;
  currentBookingDate?: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  onSubmit?: () => void;
};

const BookingSelect = ({ booking, title = "Book an appointment", currentBookingDate, submitLabel = "Review booking", submitDisabled = false, onSubmit }: BookingSelectProps) => (
  <div className={`flex min-h-[calc(100dvh-72px)] flex-col gap-5 px-4 pt-7 sm:px-6 xl:px-10 ${booking.live ? "pb-24" : "pb-6"}`}>
    <h1 className="sr-only">{title}</h1>
    <div className="grid flex-1 items-start gap-6 md:grid-cols-[280px_minmax(0,1fr)] min-[90rem]:grid-cols-[320px_minmax(0,1fr)]">
      <div className="min-w-0 md:sticky md:top-25 md:max-h-[calc(100dvh_-_124px)] md:overflow-y-auto md:overscroll-contain"><ServicePicker booking={booking} /></div>
      <section aria-label="Pick a date" className="min-w-0 space-y-3.5"><h2><StepHeading number={2}>Pick a date</StepHeading></h2><div className="grid overflow-hidden rounded-[24px] border border-line bg-surface shadow-card min-[90rem]:grid-cols-[496px_minmax(0,1fr)]"><BookingCalendar value={booking.date} onChange={booking.selectDate} currentBookingDate={currentBookingDate} live={booking.live} minDate={booking.minDate} maxDate={booking.maxDate} /><TimePicker booking={booking} /></div></section>
    </div>
    <div className="flex flex-col gap-6 rounded-card bg-inverse py-4 pr-4 pl-6 text-on-inverse sm:flex-row sm:items-center">
      <div aria-live="polite" className="flex min-w-0 flex-1 flex-wrap gap-x-8 gap-y-4">
        <div className="flex items-center gap-3"><span className={booking.service.id === "cleaning" ? "" : "rounded-control-sm bg-brand-subtle p-1"}><BookingIcon name={booking.service.id === "cleaning" ? "summary-service" : booking.service.icon} /></span><div><p className="font-medium">{booking.service.name}</p><p className="text-caption text-inverse-secondary">{booking.service.description}</p></div></div>
        <div className="flex items-center gap-3"><BookingIcon name="summary-date" /><div><p className="font-medium">{shortDate(booking.date)}</p><p className="text-caption text-inverse-secondary">{timeRange(booking.time, booking.service.duration)}</p></div></div>
        <div className="flex items-center gap-3"><BookingIcon name="summary-dentist" /><div><p className="font-medium">{booking.dentist}</p><p className="text-caption text-inverse-secondary">{booking.live ? booking.dentistValue ? "Your preferred dentist" : "Assigned when you confirm" : "We’ll confirm by email"}</p></div></div>
      </div>
      <button type="button" disabled={!booking.time || submitDisabled} onClick={onSubmit ?? (() => booking.setStage("review"))} className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-control bg-accent px-5 text-button-m text-on-accent disabled:cursor-not-allowed disabled:opacity-50">{submitLabel}<BookingIcon name="review-arrow" /></button>
    </div>
  </div>
);

export { BookingSelect };
