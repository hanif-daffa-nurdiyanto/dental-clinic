"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PortalShell } from "@/modules/portal";
import { Badge, Button } from "@/shared/ui";
import { fillingVisit } from "../data/visit-summary-data";
import { RecordPdfButton } from "./record-pdf-button";
import { VisitSummaryContent } from "./visit-summary-content";
import { VisitSummaryAside, VisitSummaryCost } from "./visit-summary-aside";

const VisitSummaryScreen = () => {
  const [receiptOnly, setReceiptOnly] = useState(false);
  const [imageLabel, setImageLabel] = useState("Before");
  const imageDialog = useRef<HTMLDialogElement>(null);
  const printReceipt = () => {
    flushSync(() => setReceiptOnly(true));
    window.print();
    setReceiptOnly(false);
  };

  return (
    <PortalShell active="record" title="Dental record" subtitle="">
      <main id="main-content" className="mx-auto max-w-[1600px] space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10 print:p-0">
        <Link href="/dental-record" className="inline-flex items-center gap-1.5 text-label-m text-brand-foreground hover:underline print:hidden"><Image src="/appointment-detail/back.svg" width={16} height={16} alt="" aria-hidden="true" />Dental record</Link>
        <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-overline text-tertiary">{receiptOnly ? "PAYMENT PREVIEW" : "VISIT SUMMARY"}</p><div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="font-editorial text-[36px] leading-11 tracking-[-0.02em]">{fillingVisit.title}</h1><Badge tone="success">Completed</Badge></div><p className="mt-2 text-body-l text-secondary">{fillingVisit.date} · {fillingVisit.time} · {fillingVisit.dentist}</p><p className="hidden print:block">Andrea Reyes · Patient TT-20418 · Design preview</p></div><div className="print:hidden"><RecordPdfButton label="Download summary (PDF)" title="Save visit summary as PDF" description="This exports the visit summary preview shown on this page." /></div></div>
        <div className={`grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_360px] ${receiptOnly ? "print:hidden" : "print:block"}`}><VisitSummaryContent /><div className="print:mt-6"><VisitSummaryAside onPrintReceipt={printReceipt} onViewImage={(label) => { setImageLabel(label); imageDialog.current?.showModal(); }} /></div></div>
        {receiptOnly && <div className="hidden print:block"><p className="mb-4 text-secondary">Payment breakdown preview · Not an official clinic receipt.</p><VisitSummaryCost /></div>}
      </main>
      <dialog ref={imageDialog} aria-labelledby="summary-image-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-lg rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40 print:hidden"><div className="space-y-5"><h2 id="summary-image-title" className="text-heading-3">{imageLabel} image</h2><Image src="/visit-summary/image-placeholder.svg" width={450} height={288} alt={`${imageLabel}: placeholder illustration from the design`} className="w-full rounded-tile" /><p className="text-secondary">This is a placeholder from the design. Clinical images are not included in this preview.</p><Button variant="secondary" onClick={() => imageDialog.current?.close()}>Close</Button></div></dialog>
    </PortalShell>
  );
};

export { VisitSummaryScreen };
