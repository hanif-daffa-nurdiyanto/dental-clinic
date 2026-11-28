import { fillingVisit } from "../data/visit-summary-data";

const VisitSummaryContent = () => (
  <div className="min-w-0 space-y-6">
    <section aria-labelledby="summary-work-title" className="rounded-card border border-line bg-surface p-5 sm:p-7 print:break-inside-avoid">
      <h2 id="summary-work-title" className="text-heading-3">What was done</h2>
      <p className="mt-4 text-body-l">{fillingVisit.description}</p>
      <dl className="mt-4 grid gap-3 sm:grid-cols-3">{fillingVisit.details.map((item) => <div key={item.label} className="rounded-tile bg-subtle px-4 py-3"><dt className="text-caption text-tertiary">{item.label}</dt><dd className="mt-1 text-label-m">{item.value}</dd></div>)}</dl>
    </section>
    <section aria-labelledby="summary-note-title" className="flex items-start gap-3.5 rounded-card bg-accent-subtle px-6 py-5 print:break-inside-avoid"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#d9eeee] text-label-m text-brand-foreground">MS</span><div><h2 id="summary-note-title" className="text-body-s text-brand-foreground">Note from Dr. Santos</h2><blockquote className="mt-1 text-body-l">“{fillingVisit.note}”</blockquote></div></section>
    <section aria-labelledby="summary-aftercare-title" className="min-h-[346px] rounded-card border border-line bg-surface p-5 sm:p-7 print:min-h-0 print:break-inside-avoid"><h2 id="summary-aftercare-title" className="text-heading-3">Looking after it</h2><ol className="mt-6 space-y-7">{fillingVisit.aftercare.map((item, index) => <li key={item.title} className="flex items-start gap-3.5"><span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-control-sm bg-brand-subtle text-caption text-brand-foreground">{index + 1}</span><div><p className="text-label-m">{item.title}</p>{item.description && <p className="mt-0.5 text-caption text-tertiary">{item.description}</p>}</div></li>)}</ol></section>
  </div>
);

export { VisitSummaryContent };
