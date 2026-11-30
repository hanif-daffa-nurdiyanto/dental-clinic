"use client";

import Link from "next/link";
import { useState } from "react";
import type { QueryKey } from "@tanstack/react-query";
import { Button } from "@/shared/ui";
import type { AppointmentDetail } from "../contracts";
import { appointmentView } from "../utils/appointment-view";
import { useCancelAppointment } from "../hooks/use-cancel-appointment";
import { CancelAppointmentModal } from "./cancel-appointment-modal";

const AppointmentCancellation = ({ row, queryKey }: { row: AppointmentDetail; queryKey: QueryKey }) => {
  const [open, setOpen] = useState(false);
  const cancellation = useCancelAppointment(row, queryKey);
  if (row.status !== "CONFIRMED") return null;
  const allowed = new Date(row.asOf).getTime() < new Date(row.cancellationDeadline).getTime() && row.asOf < row.startsAt;
  const deadline = new Intl.DateTimeFormat("en-GB", { timeZone: row.timezone, dateStyle: "long", timeStyle: "short" }).format(new Date(row.cancellationDeadline));
  return <section className="mt-6 border-t border-line pt-5"><h2 className="text-heading-3">Manage this visit</h2><p className="mt-2 text-body-s text-secondary">Cancel online before {deadline} ({row.timezone}).</p>{allowed && <Link href={`/my-appointments/${row.id}/reschedule`} className="mt-4 flex h-10 items-center justify-center rounded-control border border-line bg-surface px-4 font-medium text-brand-foreground">Reschedule appointment</Link>}<Button variant="danger" disabled={!allowed && !cancellation.uncertain} className="mt-4 w-full" onClick={() => setOpen(true)}>Cancel appointment</Button>{!allowed && <p className="mt-2 text-caption text-secondary">Online cancellation is closed. Please contact the clinic.</p>}{cancellation.error && !open && <p role="alert" className="mt-3 text-body-s text-danger-foreground">{cancellation.error}{cancellation.uncertain && " Cancellation is not confirmed. Reopen to retry the same request, or refresh the appointment."}</p>}
    {open && <CancelAppointmentModal appointment={appointmentView(row, row.asOf)} live pending={cancellation.pending} uncertain={cancellation.uncertain} error={cancellation.error} initialReason={cancellation.frozenReason} onClose={() => setOpen(false)} onConfirm={async (reason) => { try { await cancellation.submit(reason); setOpen(false); } catch { /* Server error is displayed without changing status locally. */ } }} />}
  </section>;
};

export { AppointmentCancellation };
