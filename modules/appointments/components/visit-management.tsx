"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/ui";
import type { VisitDetail } from "../data/appointment-detail-data";
import type { Appointment } from "../data/appointments-data";
import { CancelAppointmentModal, type CancellationReason } from "./cancel-appointment-modal";
import { VisitIcon } from "./visit-icon";

const VisitManagement = ({ appointment, details }: { appointment: Appointment; details: VisitDetail }) => {
  const [messageOpen, setMessageOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancellationPreview, setCancellationPreview] = useState<{ reason: CancellationReason | null } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (messageOpen) dialog.current?.showModal(); }, [messageOpen]);

  return (
    <section aria-labelledby="visit-management-title" className="rounded-card border border-line bg-surface p-6">
      <h2 id="visit-management-title" className="mb-2.5 text-heading-3">Manage this visit</h2>
      <div className="space-y-2.5">
        <a href="https://www.google.com/maps/search/?api=1&query=Arcadia+Building+Katipunan+Ave+Quezon+City" target="_blank" rel="noreferrer" className="flex h-10 w-full items-center justify-center gap-2 rounded-control border border-line-strong text-button-m hover:bg-subtle"><VisitIcon name="directions" />Get directions</a>
        <Button variant="secondary" className="w-full" onClick={() => setMessageOpen(true)}><VisitIcon name="message" />Message the clinic</Button>
        <Button variant="danger" className="w-full" onClick={() => setCancelOpen(true)}><VisitIcon name="cancel" />Cancel appointment</Button>
      </div>
      <p className="mt-2.5 text-caption text-tertiary">{details.cancelDeadline}</p>
      {cancellationPreview && <p role="status" className="mt-3 text-caption text-secondary">Cancellation preview complete{cancellationPreview.reason && ` (${cancellationPreview.reason})`}. No clinic appointment has been cancelled.</p>}
      {cancelOpen && <CancelAppointmentModal appointment={appointment} onClose={() => setCancelOpen(false)} onConfirm={(reason) => { setCancellationPreview({ reason }); setCancelOpen(false); }} />}
      <dialog ref={dialog} onClose={() => setMessageOpen(false)} aria-labelledby="visit-contact-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md space-y-5 rounded-card border border-line bg-surface p-7 text-foreground backdrop:bg-inverse/40">
        <h2 id="visit-contact-title" className="text-heading-3">Message the clinic</h2>
        <p className="text-secondary">Please call the clinic to discuss your visit. No message has been sent.</p>
        <p className="text-body-s text-tertiary">Mon–Sat, 9 AM – 6 PM · (02) 8123 4567</p>
        <div className="flex flex-wrap gap-3"><a href="tel:+63281234567" className="inline-flex h-10 items-center rounded-control bg-brand px-4 text-button-m text-on-brand">Call the clinic</a><Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button></div>
      </dialog>
    </section>
  );
};

export { VisitManagement };
