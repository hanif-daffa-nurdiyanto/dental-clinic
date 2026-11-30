import { filters, type Appointment, type AppointmentFilter } from "../data/appointments-data";

type AppointmentFiltersProps = { items: Appointment[]; value: AppointmentFilter; onChange: (filter: AppointmentFilter) => void; counts?: Record<AppointmentFilter, number> };

const AppointmentFilters = ({ items, value, onChange, counts }: AppointmentFiltersProps) => (
  <div role="tablist" aria-label="Appointment status" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-tile bg-muted p-1">
    {filters.map((filter, index) => (
      <button key={filter.id} id={`appointments-tab-${filter.id}`} type="button" role="tab" aria-selected={value === filter.id} aria-controls="appointments-panel" tabIndex={value === filter.id ? 0 : -1} onClick={() => onChange(filter.id)} onKeyDown={(event) => {
        const offsets: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
        if (!(event.key in offsets) && event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        const next = event.key === "Home" ? 0 : event.key === "End" ? filters.length - 1 : (index + offsets[event.key] + filters.length) % filters.length;
        onChange(filters[next].id);
        event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
      }} className={`flex h-9 shrink-0 items-center gap-1.5 rounded-control px-3.5 text-label-m outline-line-brand ${value === filter.id ? "bg-surface text-foreground shadow-card" : "text-secondary hover:text-foreground"}`}>
        {filter.label}<span className="text-caption text-tertiary">{counts ? counts[filter.id] : filter.id === "all" ? items.length : items.filter((item) => item.status === filter.id).length}</span>
      </button>
    ))}
  </div>
);

export { AppointmentFilters };
