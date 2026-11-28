"use client";

import { useState } from "react";
import { PortalShell } from "@/modules/portal";
import { Button } from "@/shared/ui";
import { appointments, appointmentDate, type Appointment, type AppointmentFilter } from "../data/appointments-data";
import { downloadHistory } from "../utils/download-history";
import { AppointmentIcon } from "./appointment-icon";
import { AppointmentFilters } from "./appointment-filters";
import { AppointmentCard } from "./appointment-card";
import { AppointmentDetails } from "./appointment-details";
import { AppointmentsAside } from "./appointments-aside";

const AppointmentsScreen = () => {
  const [filter, setFilter] = useState<AppointmentFilter>("all");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const filtered = appointments.filter((item) => (filter === "all" || item.status === filter) && (!selectedDate || item.date === selectedDate));
  const groups = [
    { title: "Coming up", subtitle: "in 12 days", items: filtered.filter((item) => item.status === "upcoming") },
    { title: "Past visits", subtitle: "2026", items: filtered.filter((item) => item.status !== "upcoming" && item.date.startsWith("2026")) },
    { title: "Earlier", subtitle: "2025", items: filtered.filter((item) => item.date.startsWith("2025")) },
  ];

  return (
    <PortalShell active="appointments" title="My appointments" subtitle="1 upcoming · 4 past visits">
      <main id="main-content" className="space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10">
        <h1 className="sr-only">My appointments</h1>
        <div className="flex flex-wrap items-center justify-between gap-4"><AppointmentFilters items={appointments} value={filter} onChange={setFilter} /><Button variant="secondary" onClick={() => downloadHistory(appointments)}><AppointmentIcon name="download" />Download history</Button></div>
        {selectedDate && <div className="flex flex-wrap items-center gap-3 text-body-s text-secondary"><span>{appointmentDate(selectedDate, { day: "numeric", month: "long", year: "numeric" })}</span><button type="button" onClick={() => setSelectedDate(null)} className="text-label-m text-brand-foreground underline">Show all dates</button></div>}
        <div className="grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_332px]">
          <div id="appointments-panel" role="tabpanel" aria-labelledby={`appointments-tab-${filter}`} tabIndex={0} className="min-w-0 space-y-7 outline-line-brand">
            {groups.map((group) => group.items.length > 0 && <section key={group.title} aria-label={`${group.title} ${group.subtitle}`} className="space-y-3"><div className="flex flex-wrap items-end gap-2.5"><h2 className="font-editorial text-heading-2">{group.title}</h2><p className="pb-0.5 text-body-s text-tertiary">{group.subtitle}</p></div><div className="space-y-3">{group.items.map((appointment) => <AppointmentCard key={appointment.id} appointment={appointment} onOpen={setSelectedAppointment} />)}</div></section>)}
            {filtered.length === 0 && <section className="space-y-3 rounded-card border border-line bg-surface p-8 text-center"><h2 className="text-heading-3">No appointments found</h2><p className="text-secondary">Try another status or date.</p><Button variant="secondary" onClick={() => { setFilter("all"); setSelectedDate(null); }}>Show all appointments</Button></section>}
          </div>
          <AppointmentsAside items={appointments} selectedDate={selectedDate} onSelectDate={setSelectedDate} />
        </div>
      </main>
      {selectedAppointment && <AppointmentDetails appointment={selectedAppointment} onClose={() => setSelectedAppointment(null)} />}
    </PortalShell>
  );
};

export { AppointmentsScreen };
