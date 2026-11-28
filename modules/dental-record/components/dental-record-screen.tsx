"use client";

import { useRef, useState } from "react";
import { PortalShell } from "@/modules/portal";
import { Button } from "@/shared/ui";
import {
  teeth,
  type RecordTab,
  type Treatment,
} from "../data/dental-record-data";
import { ToothChart } from "./tooth-chart";
import { ToothDetail } from "./tooth-detail";
import { RecordHistory } from "./record-history";
import { RecordIcon } from "./record-icon";
import { RecordPdfButton } from "./record-pdf-button";

const DentalRecordScreen = () => {
  const [selectedTooth, setSelectedTooth] = useState(36);
  const [tab, setTab] = useState<RecordTab>("treatments");
  const [treatment, setTreatment] = useState<Treatment | null>(null);
  const detailDialog = useRef<HTMLDialogElement>(null);

  return (
    <PortalShell
      active="record"
      title="Dental record"
      subtitle="Everything your dentist has recorded, in plain language."
    >
      <main
        id="main-content"
        className="mx-auto max-w-[1600px] space-y-6 px-4 py-7 sm:px-6 xl:px-10 print:px-0 print:py-0"
      >
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h1 className="font-editorial text-[36px] leading-11 tracking-[-0.02em]">
              Your dental record
            </h1>
            <p className="mt-1 text-secondary">
              Last updated 4 May 2026 by Dr. Maria Santos
            </p>
            <p className="hidden print:block">
              Andrea Reyes · Patient TT-20418 · Design preview
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 print:hidden">
            <Button variant="secondary" onClick={() => window.print()}>
              <RecordIcon name="print" />
              Print
            </Button>
            <RecordPdfButton
              label="Download full record (PDF)"
              title="Save your record as PDF"
              description="This preview includes the tooth chart, selected tooth, and two available treatment entries. A complete clinic record is not connected yet."
            />
          </div>
        </div>
        <div className="grid min-w-0 items-start gap-6 min-[1440px]:grid-cols-[minmax(0,1fr)_340px] print:block">
          <ToothChart
            selectedTooth={selectedTooth}
            onSelect={setSelectedTooth}
          />
          <div className="print:mt-6">
            <ToothDetail
              tooth={teeth.find((tooth) => tooth.number === selectedTooth)!}
            />
          </div>
        </div>
        <RecordHistory
          tab={tab}
          onTabChange={setTab}
          onView={(item) => {
            setTreatment(item);
            detailDialog.current?.showModal();
          }}
        />
      </main>
      <dialog
        ref={detailDialog}
        aria-labelledby="treatment-title"
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40 print:hidden"
      >
        {treatment && (
          <div className="space-y-5">
            <div>
              <h2 id="treatment-title" className="text-heading-2">
                {treatment.title}
              </h2>
              <p className="mt-2 text-secondary">{treatment.description}</p>
            </div>
            <dl className="divide-y divide-line">
              {[
                ["Date", treatment.date],
                ["Tooth", treatment.tooth],
                ["Dentist", treatment.dentist],
                ["Cost", treatment.cost],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-3">
                  <dt className="text-secondary">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-body-s text-tertiary">
              Only the information supplied in this preview is available.
            </p>
            <Button
              variant="secondary"
              onClick={() => detailDialog.current?.close()}
            >
              Close
            </Button>
          </div>
        )}
      </dialog>
    </PortalShell>
  );
};

export { DentalRecordScreen };
