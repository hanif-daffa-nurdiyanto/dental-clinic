import { useState } from "react";
import { Button } from "@/shared/ui";
import { dateKey, formatDate, isAvailableDate, parseDate, referenceDate } from "../data/booking-data";
import { BookingIcon } from "./booking-icon";

type BookingCalendarProps = {
  value: string;
  onChange: (date: string) => void;
  currentBookingDate?: string;
};

const BookingCalendar = ({ value, onChange, currentBookingDate }: BookingCalendarProps) => {
  const [month, setMonth] = useState(() => {
    const initial = parseDate(value);
    return new Date(Date.UTC(initial.getUTCFullYear(), initial.getUTCMonth(), 1, 12));
  });
  const start = new Date(month);
  start.setUTCDate(1 - start.getUTCDay());
  const cellCount = Math.ceil((month.getUTCDay() + new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate()) / 7) * 7;
  const days = Array.from({ length: cellCount }, (_, index) => new Date(start.getTime() + index * 86400000));
  const changeMonth = (offset: number) => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, 1, 12)));

  return (
    <div className="min-w-0 px-4 py-6 sm:px-7">
      <div className="mx-auto flex max-w-110 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-heading-2">{formatDate(dateKey(month), { month: "long", year: "numeric" })}</h2><div className="flex items-center gap-2"><Button variant="secondary" size="sm" onClick={() => setMonth(new Date(Date.UTC(2026, 9, 1, 12)))}>Today</Button><button type="button" aria-label="Previous month" onClick={() => changeMonth(-1)} className="flex size-8 items-center justify-center rounded-control-sm border border-line"><BookingIcon name="month-previous" /></button><button type="button" aria-label="Next month" onClick={() => changeMonth(1)} className="flex size-8 items-center justify-center rounded-control-sm border border-line"><BookingIcon name="month-next" /></button></div></div>
        <div className="grid grid-cols-7 gap-2 text-center text-overline text-tertiary" aria-hidden="true">{["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => <span key={day}>{day}</span>)}</div>
        <div role="group" aria-label={formatDate(dateKey(month), { month: "long", year: "numeric" })} className="grid grid-cols-7 gap-2">
          {days.map((day) => {
            const key = dateKey(day);
            const outside = day.getUTCMonth() !== month.getUTCMonth();
            const unavailable = outside || !isAvailableDate(key);
            const selected = key === value;
            const outlined = key === (currentBookingDate ?? referenceDate);
            return (
              <button key={key} type="button" disabled={unavailable} aria-pressed={selected} aria-label={formatDate(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} onClick={() => onChange(key)} className={`flex aspect-square w-full max-w-14 flex-col items-center justify-center gap-[3px] rounded-control border text-body-m focus-visible:shadow-focus focus-visible:outline-line-brand ${selected ? "border-brand bg-brand font-medium text-on-brand" : unavailable ? "border-transparent text-disabled" : outlined ? "border-line-brand bg-surface font-medium text-brand-foreground" : "border-line-subtle bg-surface font-medium hover:bg-brand-subtle"} ${outside ? "opacity-50" : ""}`}>
                <span>{day.getUTCDate()}</span>{unavailable ? <span className="size-[5px]" /> : <BookingIcon name={selected ? "day-selected" : "day-open"} />}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-caption text-secondary"><span className="flex items-center gap-2"><BookingIcon name="legend-open" />Slots open</span><span className="flex items-center gap-2"><span className="size-3 rounded-sm border border-line-brand" />{currentBookingDate ? "Current booking" : "Today"}</span><span className="flex items-center gap-2"><span className="size-3 rounded-sm bg-brand" />Your pick</span><span className="flex items-center gap-2"><span className="text-disabled">14</span>Closed or full</span></div>
      </div>
    </div>
  );
};

export { BookingCalendar };
