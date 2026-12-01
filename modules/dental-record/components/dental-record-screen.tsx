"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PortalShell } from "@/modules/portal";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { overviewOptions } from "../queries/record-queries";
import type { RecordItem, RecordTab } from "../contracts";
import { ToothChart } from "./tooth-chart";
import { ToothDetail } from "./tooth-detail";
import { RecordHistory } from "./record-history";
import { DownloadPdfButton } from "@/modules/documents/client";
import { RecordIcon } from "./record-icon";

const RecordItemDialog = ({
  item,
  timezone,
  onClose,
}: {
  item: RecordItem;
  timezone: string;
  onClose: () => void;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const date = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    dateStyle: "long",
  }).format(
    new Date(
      item.kind === "files"
        ? item.recordedAt
        : item.kind === "prescriptions"
          ? item.issuedAt
          : item.occurredAt,
    ),
  );
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="record-detail-title"
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg space-y-5 overflow-y-auto rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40 print:hidden"
    >
      <h2 id="record-detail-title" className="text-heading-2">
        {item.kind === "treatments" ? item.title : item.label}
      </h2>
      <p className="text-secondary">
        {date} · {item.authorName}
      </p>
      {item.isSynthetic && (
        <p
          role="status"
          className="rounded-control bg-brand-subtle p-3 text-body-s"
        >
          Synthetic demo example. This does not represent a real patient record.
        </p>
      )}
      {item.kind === "treatments" && (
        <>
          <p className="whitespace-pre-wrap wrap-break-word">
            {item.description}
          </p>
          <p>
            {item.toothNumber ? `Tooth ${item.toothNumber}` : "Whole visit"} ·
            Quantity {item.quantity}
          </p>
          <p>
            {new Intl.NumberFormat("en-PH", {
              style: "currency",
              currency: item.currency,
            }).format(item.amountMinor / 100)}
          </p>
        </>
      )}
      {item.kind === "files" && (
        <>
          <p>
            {item.category} · {item.mimeType}
          </p>
          {item.byteSize !== null && <p>{item.byteSize} bytes</p>}
          <p className="text-secondary">
            {item.hasStoredFile
              ? "File is available to download."
              : item.generatedExample ? "Synthetic placeholder available; not a patient image." : "Metadata only. No file is available to download."}
          </p>
        </>
      )}
      {item.kind === "prescriptions" && (
        <p className="whitespace-pre-wrap wrap-break-word">
          {item.instructions}
        </p>
      )}
      {item.kind === "files" && item.downloadable && <a href={`/api/dental-record/files/${item.id}/download`} download className="inline-flex text-brand-foreground underline">Download file</a>}
      <Link href={`/dental-record/${item.visitId}`} className="inline-flex text-brand-foreground underline">View visit summary</Link>
      <Button variant="secondary" onClick={() => dialog.current?.close()}>
        Close
      </Button>
    </dialog>
  );
};
const DentalRecordScreen = () => {
  const scope = useQueryScope();
  const identity = usePortalIdentity();
  const query = useQuery(
    overviewOptions(scope, identity?.patient?.id ?? "self"),
  );
  const [selectedTooth, setSelectedTooth] = useState(36);
  const [selection, setSelection] = useState<{ tab: RecordTab; page: number }>({
    tab: "treatments",
    page: 1,
  });
  const [item, setItem] = useState<RecordItem | null>(null);
  const data = query.data;
  return (
    <PortalShell
      active="record"
      title="Dental record"
      subtitle="Everything your dentist has recorded, in plain language."
    >
      {!data ? (
        query.isError ? (
          <main id="main-content" className="p-6">
            <p role="alert">Could not load your dental record.</p>
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </main>
        ) : (
          <PortalContentSkeleton />
        )
      ) : (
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
                {data.latestVisit
                  ? `Latest visit ${new Intl.DateTimeFormat("en-GB", { timeZone: data.timezone, dateStyle: "long" }).format(new Date(data.latestVisit.occurredAt))} · ${data.latestVisit.authorName}`
                  : "No visits recorded yet."}
              </p>
              <p className="hidden print:block">
                {identity?.patient?.firstName} {identity?.patient?.lastName} ·
                Patient {identity?.patient?.patientNumber}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 print:hidden">            <Button
              variant="secondary"
              onClick={() => window.print()}
              className="print:hidden"
            >
              <RecordIcon name="print" />
              Print current view
            </Button><DownloadPdfButton href="/api/documents/record" label="Download full record (PDF)" /></div>
          </div>
          {query.isError && (
            <p role="alert" className="text-danger-foreground">
              Could not refresh this record. Showing the last loaded data.
            </p>
          )}
          {data.isSynthetic && (
            <p
              role="status"
              className="rounded-control bg-brand-subtle p-4 text-secondary"
            >
              Synthetic demo record. These examples do not represent real
              patient treatment, prescriptions or files.
            </p>
          )}
          {data.teeth.length === 0 && (
            <p className="rounded-card border border-line bg-surface p-5 text-secondary">
              No teeth recorded yet. Unrecorded teeth are not assessed as
              healthy.
            </p>
          )}
          <div className="grid min-w-0 items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_340px] print:block">
            <ToothChart
              data={data}
              selectedTooth={selectedTooth}
              onSelect={setSelectedTooth}
            />
            <ToothDetail key={selectedTooth} number={selectedTooth} />
          </div>
          <RecordHistory
            selection={selection}
            totals={data.totals}
            onChange={setSelection}
            onView={setItem}
          />
          <p className="text-caption text-tertiary print:hidden">
            Printing includes the current view. The PDF includes all recorded visits and teeth.
          </p>
          {item && (
            <RecordItemDialog
              item={item}
              timezone={data.timezone}
              onClose={() => setItem(null)}
            />
          )}
        </main>
      )}
    </PortalShell>
  );
};

export { DentalRecordScreen };
