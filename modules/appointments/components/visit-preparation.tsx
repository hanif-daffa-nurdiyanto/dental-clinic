import { PortalIcon } from "@/shared/ui";
import { preparationItems } from "../data/appointment-detail-data";

const VisitPreparation = () => (
  <section aria-labelledby="visit-preparation-title" className="rounded-card border border-line bg-surface p-5 sm:p-7">
    <h2 id="visit-preparation-title" className="pb-1.5 text-heading-3">Before you come</h2>
    <ul className="mt-1.5 space-y-1.5">{preparationItems.map((item) => <li key={item.title} className="flex items-center gap-3 py-2"><span aria-label={item.done ? "Completed" : "To prepare"} className={`flex size-5.5 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-accent" : "border-[1.5px] border-line-strong"}`}>{item.done && <PortalIcon name="check-small" />}</span><div><p className="font-medium">{item.title}</p>{item.description && <p className="text-caption text-tertiary">{item.description}</p>}</div></li>)}</ul>
  </section>
);

export { VisitPreparation };
