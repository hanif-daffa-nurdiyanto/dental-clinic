import type { BookingState } from "../hooks/use-booking";
import { DemoImage } from "@/modules/demo-assets/components/demo-image";
import { BookingIcon } from "./booking-icon";
import { StepHeading } from "./step-heading";

const ServicePicker = ({ booking }: { booking: BookingState }) => (
  <div className="space-y-3.5">
    <fieldset>
      <legend className="mb-3.5"><StepHeading number={1}>What do you need?</StepHeading></legend>
      <div className="space-y-2">{booking.services.map((service) => (
        <label key={service.id} className={`flex cursor-pointer items-center gap-3.5 rounded-tile border px-4 py-3.5 has-focus-visible:shadow-focus ${booking.service.id === service.id ? "border-line-brand bg-brand-subtle" : "border-line bg-surface hover:border-line-strong"}`}>
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-control ${booking.service.id === service.id ? "bg-surface" : "bg-brand-subtle"}`}><BookingIcon name={service.icon} /></span>
          <span className="min-w-0 flex-1"><span className="block font-medium">{service.name}</span><span className="mt-0.5 block text-body-s text-secondary">{service.description}</span></span>
          <input type="radio" name="service" value={service.id} checked={booking.service.id === service.id} onChange={() => booking.selectService(service.id)} className="size-5 shrink-0 appearance-none rounded-full border-[1.5px] border-line-strong bg-surface checked:border-6 checked:border-brand" />
        </label>
      ))}</div>
    </fieldset>
    <div className="space-y-1.5"><label htmlFor="booking-dentist" className="block text-label-m">Preferred dentist</label><div className="relative flex items-center"><span className="pointer-events-none absolute left-3.5"><BookingIcon name="dentist-select" /></span><select id="booking-dentist" value={booking.dentistValue} onChange={(event) => booking.selectDentist(event.target.value)} className="h-field w-full appearance-none rounded-control border border-line bg-surface pr-10 pl-10.5 outline-none focus:border-line-brand focus:shadow-focus">{booking.dentistOptions.map((dentist) => <option key={dentist.id} value={dentist.id}>{dentist.name}</option>)}</select><span className="pointer-events-none absolute right-3.5"><BookingIcon name="select-chevron" /></span></div></div>
    {booking.dentistAsset && <DemoImage asset={booking.dentistAsset} portrait label={booking.dentist} />}
  </div>
);

export { ServicePicker };
