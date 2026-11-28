import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/shared/ui";
import { fillingVisit } from "../data/visit-summary-data";
import { RecordPdfButton } from "./record-pdf-button";

const VisitSummaryCost = ({
  onPrintReceipt,
}: {
  onPrintReceipt?: () => void;
}) => (
  <section
    id="visit-summary-cost"
    aria-label="Visit cost"
    className="scroll-mt-25 rounded-card border border-line bg-surface p-6 print:break-inside-avoid"
  >
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-heading-3">Cost</h2>
      <Badge tone="success">Paid</Badge>
    </div>
    <dl className="mt-3.5 divide-y divide-line-subtle">
      {fillingVisit.costs.map((item) => (
        <div
          key={item.label}
          className="flex justify-between gap-3 py-3 text-body-s"
        >
          <dt className="text-secondary">{item.label}</dt>
          <dd>{item.amount}</dd>
        </div>
      ))}
    </dl>
    <div className="mt-3 flex items-baseline justify-between gap-3">
      <span>Total</span>
      <strong className="text-[28px] leading-9 tracking-[-0.02em]">
        {fillingVisit.total}
      </strong>
    </div>
    {onPrintReceipt && (
      <div className="mt-2.5 print:hidden">
        <RecordPdfButton
          label="Download receipt"
          title="Save receipt preview as PDF"
          description="Only the payment breakdown shown here is available. An official clinic receipt is not connected."
          variant="secondary"
          className="w-full"
          onPrint={onPrintReceipt}
        />
      </div>
    )}
  </section>
);

const VisitSummaryAside = ({
  onPrintReceipt,
  onViewImage,
}: {
  onPrintReceipt: () => void;
  onViewImage: (label: string) => void;
}) => (
  <aside
    aria-label="Visit payment, images, and next step"
    className="min-w-0 space-y-4"
  >
    <VisitSummaryCost onPrintReceipt={onPrintReceipt} />
    <section
      aria-labelledby="summary-images-title"
      className="rounded-card border border-line bg-surface p-6 print:break-inside-avoid"
    >
      <h2 id="summary-images-title" className="text-heading-3">
        From this visit
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {["Before", "After"].map((label) => (
          <figure key={label}>
            <button
              type="button"
              aria-label={`View ${label.toLowerCase()} image preview`}
              onClick={() => onViewImage(label)}
              className="block w-full rounded-tile focus-visible:outline-2 focus-visible:outline-line-brand"
            >
              <Image
                src="/visit-summary/image-placeholder.svg"
                width={150}
                height={96}
                alt={`${label}: placeholder illustration from the design`}
                className="w-full rounded-tile"
              />
            </button>
            <figcaption className="mt-1 text-caption text-secondary">
              {label}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
    <section
      aria-labelledby="summary-next-title"
      className="rounded-card border border-line bg-surface p-6 print:break-inside-avoid"
    >
      <p className="text-overline text-tertiary">NEXT STEP</p>
      <h2 id="summary-next-title" className="mt-2.5 text-title">
        Cleaning &amp; polish
      </h2>
      <p className="mt-2.5 text-body-s text-secondary">
        Booked for Wed, 14 October at 10:30 AM
      </p>
      <Link
        href="/my-appointments/cleaning-oct-2026"
        className="mt-2.5 flex h-10 items-center justify-center rounded-control bg-brand-subtle text-button-m text-brand-foreground hover:bg-brand-muted print:hidden"
      >
        View appointment
      </Link>
    </section>
  </aside>
);

export { VisitSummaryAside, VisitSummaryCost };
