import { PortalAction, PortalButton } from "@/modules/portal";
import { Badge } from "@/shared/ui";
import { PortalIcon } from "@/shared/ui/portal-icon";
import { treatmentSteps } from "../data/home-data";

const TreatmentPlan = () => (
  <section aria-labelledby="treatment-title" className="space-y-5 rounded-card border border-line bg-surface p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="treatment-title" className="text-heading-3">Your treatment plan</h2><p className="text-body-s text-secondary">2 of 4 steps done</p></div>
    <div role="progressbar" aria-label="Treatment plan completion" aria-valuenow={2} aria-valuemin={0} aria-valuemax={4} className="flex gap-1.5"><span className="h-1.5 flex-1 rounded-full bg-accent" /><span className="h-1.5 flex-1 rounded-full bg-accent" /><span className="h-1.5 flex-1 rounded-full bg-brand" /><span className="h-1.5 flex-1 rounded-full bg-muted" /></div>
    <ol className="divide-y divide-line-subtle">
      {treatmentSteps.map((step, index) => (
        <li key={step.title} className="grid grid-cols-[28px_minmax(0,1fr)] items-center gap-3.5 py-3.5 sm:flex">
          <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-label-s ${step.state === "done" ? "bg-accent" : step.state === "booked" ? "bg-brand text-on-brand" : "border border-line-strong text-tertiary"}`}>{step.state === "done" ? <PortalIcon name="check" /> : index + 1}</span>
          <PortalAction action={step.state === "booked" ? "appointment" : "record"} className={`min-w-0 flex-1 text-left ${step.state === "done" ? "text-secondary" : "text-foreground"}`}><span className="block text-body-l font-medium">{step.title}</span><span className="mt-0.5 block text-body-s text-secondary">{step.description}</span></PortalAction>
          {step.state === "booked" && <div className="col-start-2 sm:contents"><Badge tone="brand">Booked</Badge></div>}
          {step.state === "upcoming" && <div className="col-start-2 flex items-center gap-3.5 sm:contents"><Badge>Not booked</Badge><PortalButton action="booking" variant="soft" size="sm">Book</PortalButton></div>}
        </li>
      ))}
    </ol>
  </section>
);

export { TreatmentPlan };
