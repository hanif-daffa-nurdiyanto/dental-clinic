import { shortDate } from "../data/booking-data";
import type { BookingState } from "../hooks/use-booking";
import { BookingIcon } from "./booking-icon";
import { StepHeading } from "./step-heading";

const TimePicker = ({ booking }: { booking: BookingState }) => (
  <section aria-label="Choose a time" className="min-w-0 space-y-4 border-t border-line p-6 min-[90rem]:border-t-0 min-[90rem]:border-l">
    <div className="space-y-1"><h2><StepHeading number={3}>Choose a time</StepHeading></h2><p className="text-body-s text-secondary">{shortDate(booking.date)} · {booking.availabilityLoading ? "Loading times" : `${booking.slots.filter((slot) => slot.available).length} open`}</p></div>
    {booking.availabilityLoading && <div aria-busy="true"><p role="status" className="sr-only">Loading available times…</p><div aria-hidden="true" className="grid grid-cols-2 gap-2 motion-safe:animate-pulse sm:grid-cols-3 min-[90rem]:grid-cols-2">{[1, 2, 3, 4, 5, 6].map((slot) => <div key={slot} className="h-10 rounded-control bg-muted" />)}</div></div>}{booking.availabilityError && <p role="alert" className="text-danger-foreground">{booking.availabilityError}</p>}{!booking.availabilityLoading && !booking.availabilityError && booking.slots.length === 0 && <p className="text-secondary">No times available. Choose another date or dentist.</p>}{!booking.availabilityLoading && (["morning", "afternoon"] as const).map((period) => <fieldset key={period}><legend className="mb-2 text-overline text-tertiary uppercase">{period}</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-3 min-[90rem]:grid-cols-2">{booking.slots.filter((slot) => slot.period === period).map((slot) => <button key={slot.value} type="button" disabled={!slot.available || booking.availabilityLoading} aria-pressed={booking.time === slot.value} onClick={() => booking.setTime(slot.value)} className={`flex h-10 items-center justify-center rounded-control border font-medium outline-line-brand disabled:cursor-not-allowed ${!slot.available ? "border-transparent bg-muted text-disabled" : booking.time === slot.value ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:bg-brand-subtle"}`}>{slot.label}</button>)}</div></fieldset>)}
    <details className="rounded-control bg-subtle px-3 py-2.5 text-body-s text-secondary"><summary className="flex cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden"><BookingIcon name="waitlist" /><span>Nothing fits? Join the waitlist.</span></summary><p className="mt-3">Call <a href="tel:+63281234567" className="font-medium text-brand-foreground underline">(02) 8123 4567</a> to ask about the next opening.</p></details>
  </section>
);

export { TimePicker };
