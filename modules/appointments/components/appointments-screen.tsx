"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PortalShell } from "@/modules/portal";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import type { AppointmentFilter } from "../data/appointments-data";
import { listQueryOptions } from "../queries/appointment-queries";
import { appointmentView } from "../utils/appointment-view";
import { AppointmentIcon } from "./appointment-icon";
import { AppointmentFilters } from "./appointment-filters";
import { AppointmentCard } from "./appointment-card";
import { AppointmentsAside } from "./appointments-aside";

const AppointmentsScreen = () => {
  const scope = useQueryScope(); const identity = usePortalIdentity();
  const [selection, setSelection] = useState<{ filter: AppointmentFilter; date?: string; page: number }>({ filter: "all", page: 1 });
  const [exporting, setExporting] = useState(false); const [exportError, setExportError] = useState("");
  const query = useQuery(listQueryOptions(scope, identity?.patient?.id ?? "self", { ...selection, pageSize: 10 }));
  const download = async () => {
    setExporting(true); setExportError("");
    try {
      const response = await fetch(`/api/appointments/export?${new URLSearchParams({ filter: selection.filter, ...(selection.date && { date: selection.date }) })}`, { credentials: "same-origin", cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 413 ? "Choose a status or date to export fewer appointments." : "Could not export history. Try again.");
      const url = URL.createObjectURL(await response.blob()); const link = document.createElement("a"); link.href = url; link.download = "appointment-history.csv"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { setExportError(error instanceof Error ? error.message : "Could not export history."); }
    finally { setExporting(false); }
  };
  const data = query.data;
  if (!data) return <PortalShell active="appointments" title="My appointments" subtitle="Your visits and booking history">{query.isError ? <p role="alert" className="p-6">Could not load appointments. Refresh to try again.</p> : <PortalContentSkeleton variant="list" />}</PortalShell>;
  const items = data.items.map((row) => appointmentView(row, data.asOf));
  const groups = [{ title: "Coming up", items: items.filter((row) => row.status === "upcoming") }, { title: selection.filter === "cancelled" ? "Cancelled visits" : "Visit history", items: items.filter((row) => row.status !== "upcoming") }];
  return <PortalShell active="appointments" title="My appointments" subtitle={`${data.counts.upcoming} upcoming · ${data.counts.completed} past · ${data.counts.cancelled} cancelled`}><main id="main-content" className="space-y-6 px-4 pt-7 pb-24 sm:px-6 xl:px-10"><h1 className="sr-only">My appointments</h1>
    <div className="flex flex-wrap items-center justify-between gap-4"><AppointmentFilters items={items} counts={data.counts} value={selection.filter} onChange={(filter) => setSelection((current) => ({ ...current, filter, page: 1 }))} /><Button variant="secondary" disabled={exporting} onClick={() => { void download(); }}><AppointmentIcon name="download" />{exporting ? "Downloading…" : "Download history"}</Button></div>
    {exportError && <p role="alert" className="text-danger-foreground">{exportError}</p>}
    {selection.date && <p className="text-secondary">Clinic date: {selection.date} <button type="button" onClick={() => setSelection((current) => ({ ...current, date: undefined, page: 1 }))} className="ml-3 text-brand-foreground underline">Show all dates</button></p>}
    <div className="grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_332px]"><div id="appointments-panel" role="tabpanel" aria-labelledby={`appointments-tab-${selection.filter}`} tabIndex={0} className="min-w-0 space-y-7 outline-line-brand">{groups.map((group) => group.items.length > 0 && <section key={group.title} className="space-y-3"><h2 className="font-editorial text-heading-2">{group.title}</h2>{group.items.map((item) => <AppointmentCard key={item.id} appointment={item} live onOpen={() => {}} />)}</section>)}
    {items.length === 0 && <section className="space-y-3 rounded-card border border-line bg-surface p-8 text-center"><h2 className="text-heading-3">No appointments found</h2><p className="text-secondary">Try another status or date.</p><Button variant="secondary" onClick={() => setSelection({ filter: "all", page: 1 })}>Show all appointments</Button></section>}
    <nav aria-label="Appointment pages" className="flex flex-wrap items-center justify-between gap-3"><Button variant="secondary" disabled={data.page <= 1} onClick={() => setSelection((current) => ({ ...current, page: data.page - 1 }))}>Previous</Button><p className="text-caption text-secondary">Page {data.page} of {data.pages} · {data.total} visits</p><Button variant="secondary" disabled={data.page >= data.pages} onClick={() => setSelection((current) => ({ ...current, page: data.page + 1 }))}>Next</Button></nav></div>
    <AppointmentsAside items={items} selectedDate={selection.date ?? null} today={data.today} nextAppointment={data.next ? appointmentView(data.next, data.asOf) : null} onSelectDate={(date) => setSelection((current) => ({ ...current, date: date ?? undefined, page: 1 }))} /></div>
  </main></PortalShell>;
};

export { AppointmentsScreen };
