import { useState } from "react";
import { appointmentDate, type Appointment } from "../data/appointments-data";
import { AppointmentIcon } from "./appointment-icon";

type AppointmentsAsideProps = { items: Appointment[]; selectedDate: string | null; onSelectDate: (date: string | null) => void; today: string; nextAppointment?: Appointment | null };

const AppointmentsAside = ({ items, selectedDate, onSelectDate, today, nextAppointment }: AppointmentsAsideProps) => {
  const [month, setMonth] = useState(() => new Date(`${(selectedDate ?? today).slice(0, 7)}-01T12:00:00Z`));
  const monthKey = month.toISOString().slice(0, 10);
  const offset = month.getUTCDay();
  const days = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const upcoming = nextAppointment ?? items.find((item) => item.status === "upcoming" && item.date.startsWith(monthKey.slice(0, 7)));
  const moveMonth = (direction: number) => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + direction, 1, 12)));

  return (
    <aside aria-label="Appointment calendar and visit information" className="min-w-0 space-y-4">
      <section className="space-y-3 rounded-card border border-line bg-surface p-5">
        <div className="flex items-center justify-between"><h2 className="text-title">{appointmentDate(monthKey, { month: "long", year: "numeric" })}</h2><div className="flex gap-1"><button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}><AppointmentIcon name="month-previous" /></button><button type="button" aria-label="Next month" onClick={() => moveMonth(1)}><AppointmentIcon name="month-next" /></button></div></div>
        <div className="grid grid-cols-7 gap-x-0.5 gap-y-0.5 text-center">
          {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => <span key={index} aria-hidden="true" className="flex h-7 items-center justify-center text-caption text-tertiary">{day}</span>)}
          {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}
          {Array.from({ length: days }, (_, index) => {
            const day = index + 1;
            const date = `${monthKey.slice(0, 7)}-${String(day).padStart(2, "0")}`;
            const highlighted = selectedDate === date || (!selectedDate && upcoming?.date === date);
            return <button key={date} type="button" aria-label={appointmentDate(date, { day: "numeric", month: "long", year: "numeric" })} aria-pressed={selectedDate === date} onClick={() => onSelectDate(selectedDate === date ? null : date)} className={`flex h-9 items-center justify-center rounded-control border outline-line-brand ${highlighted ? "border-brand bg-brand text-on-brand" : date === today ? "border-line-brand font-medium text-brand-foreground" : "border-transparent text-secondary hover:bg-brand-subtle"}`}>{day}</button>;
          })}
        </div>
        <button type="button" onClick={() => onSelectDate(upcoming?.date ?? null)} className="flex min-h-10 w-full items-center gap-2 rounded-control bg-brand-subtle px-3 py-2 text-left text-body-s"><span className="size-2.5 shrink-0 rounded-sm bg-brand" /><span>{upcoming ? `${appointmentDate(upcoming.date, { weekday: "short", day: "numeric", month: "short" })} · ${upcoming.title}, ${upcoming.time}` : "Select a date to filter your visits"}</span></button>
      </section>
      <section className="space-y-2.5 rounded-card border border-line bg-surface p-5"><h2 className="text-title">Changing a visit</h2><p className="flex items-start gap-2.5 text-body-s text-secondary"><AppointmentIcon name="reschedule" /><span>Check your appointment details before changing a visit.</span></p><p className="flex items-start gap-2.5 text-body-s text-secondary"><AppointmentIcon name="cancel" /><span>Cancellation availability depends on clinic policy and visit status.</span></p><p className="flex items-start gap-2.5 text-body-s text-secondary"><AppointmentIcon name="phone" /><span>Running late? Call <a href="tel:+63281234567" className="hover:underline">(02) 8123 4567</a>.</span></p></section>
    </aside>
  );
};

export { AppointmentsAside };
