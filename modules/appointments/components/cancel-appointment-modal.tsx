"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PortalButton } from "@/modules/portal";
import { Button } from "@/shared/ui";
import { appointmentDate, type Appointment } from "../data/appointments-data";

const cancellationReasons = ["Schedule conflict", "Feeling unwell", "No longer needed", "Cost", "Other"] as const;
type CancellationReason = (typeof cancellationReasons)[number];
type CancelAppointmentModalProps = {
  appointment: Appointment;
  onClose: () => void;
  onConfirm: (reason: CancellationReason | null) => void;
};

const CancelAppointmentModal = ({ appointment, onClose, onConfirm }: CancelAppointmentModalProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<CancellationReason | null>("Schedule conflict");
  useEffect(() => { dialog.current?.showModal(); }, []);
  const date = `${appointmentDate(appointment.date, { weekday: "short" })}, ${appointmentDate(appointment.date, { day: "numeric", month: "long" })}`;

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="cancel-appointment-title" aria-describedby="cancel-appointment-description" className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-130 overflow-y-auto rounded-[24px] border-0 bg-surface p-6 text-foreground shadow-dialog backdrop:bg-inverse/50 sm:p-8 sm:pb-7">
      <div className="space-y-5">
        <div className="flex h-12 items-start justify-between">
          <span className="flex size-12 items-center justify-center rounded-[14.4px] bg-danger-subtle"><Image src="/appointment-cancel/calendar.svg" width={24} height={24} loading="eager" alt="" aria-hidden="true" /></span>
          <button type="button" aria-label="Close cancellation dialog" onClick={() => dialog.current?.close()} className="rounded-sm focus-visible:shadow-focus focus-visible:outline-line-brand"><Image src="/appointment-cancel/close.svg" width={20} height={20} loading="eager" alt="" aria-hidden="true" /></button>
        </div>
        <div className="space-y-1.5">
          <h2 id="cancel-appointment-title" className="font-editorial text-heading-2">Cancel this appointment?</h2>
          <p id="cancel-appointment-description" className="text-secondary">{appointment.title} on {date}{appointment.time && ` at ${appointment.time}`}. There’s no fee, and the slot goes to another patient.</p>
        </div>
        <div role="group" aria-labelledby="cancel-reason-label" className="space-y-2.5">
          <p id="cancel-reason-label" className="text-label-m">What changed? (optional)</p>
          <div className="flex flex-wrap gap-2">{cancellationReasons.map((choice) => <button key={choice} type="button" aria-pressed={reason === choice} onClick={() => setReason(reason === choice ? null : choice)} className={`flex h-10 min-w-18 items-center justify-center rounded-control border px-4 font-medium focus-visible:shadow-focus focus-visible:outline-line-brand ${reason === choice ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:bg-subtle"}`}>{choice}</button>)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-[14px] bg-brand-subtle px-4 py-3 sm:flex-nowrap">
          <Image src="/appointment-cancel/reschedule.svg" width={18} height={18} loading="eager" alt="" aria-hidden="true" className="shrink-0" />
          <p className="min-w-0 flex-1 font-medium">Just need a different time?</p>
          <PortalButton action="reschedule" variant="ghost" size="sm" className="w-full sm:w-auto" onClick={onClose}>Reschedule instead</PortalButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button variant="secondary" size="lg" onClick={() => dialog.current?.close()}>Keep appointment</Button>
          <Button variant="danger" size="lg" onClick={() => { dialog.current?.close(); onConfirm(reason); }}>Yes, cancel it</Button>
        </div>
      </div>
    </dialog>
  );
};

export { CancelAppointmentModal };
export type { CancellationReason };
