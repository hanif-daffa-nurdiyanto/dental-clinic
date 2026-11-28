import type { VisitDetail } from "../data/appointment-detail-data";
import { VisitIcon } from "./visit-icon";

const VisitStatus = ({ details }: { details: VisitDetail }) => (
  <section aria-labelledby="visit-status-title" className="rounded-card border border-line bg-surface p-6">
    <h2 id="visit-status-title" className="mb-3 text-heading-3">Status</h2>
    <ol>{details.timeline.map((step, index) => <li key={step.title} className={`relative flex gap-3 ${index < details.timeline.length - 1 ? "min-h-12" : "min-h-11.5"}`}><span className={`relative z-1 flex size-5 shrink-0 items-center justify-center rounded-full ${step.done ? "bg-accent" : "border-[1.5px] border-line-strong bg-surface"}`}>{step.done && <VisitIcon name="check" />}</span>{index < details.timeline.length - 1 && <span aria-hidden="true" className={`absolute top-5 bottom-0 left-[9px] w-0.5 ${step.done && details.timeline[index + 1].done ? "bg-accent" : "bg-line"}`} />}<div><h3 className={step.done ? "font-medium" : "font-medium text-secondary"}>{step.title}</h3><p className="text-caption text-tertiary">{step.description}</p></div></li>)}</ol>
  </section>
);

export { VisitStatus };
