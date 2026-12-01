import Link from "next/link";
import { Badge } from "@/shared/ui";
import { PortalIcon } from "@/shared/ui/portal-icon";
import type { HomeData } from "../contracts";
import { homeDate } from "../data/home-data";
const states = { done: "Completed", booked: "Booked", planned: "Not booked", cancelled: "Cancelled", missed: "Missed", pending: "Awaiting clinic update" };
const TreatmentPlan = ({ data }: { data: HomeData }) => (
  <section aria-labelledby="treatment-title" className="space-y-5 rounded-card border border-line bg-surface p-5 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-2"><h2 id="treatment-title" className="text-heading-3">Your treatment plan</h2>{data.plan.total > 0 && <p className="text-body-s text-secondary">{data.plan.completed} of {data.plan.total} steps done</p>}</div>
    {data.plan.total === 0 && <p className="text-secondary">No treatment plan has been recorded by your clinic.</p>}
    {data.plan.total > 0 && <><progress aria-label="Treatment plan completion" max={data.plan.total} value={data.plan.completed} className="h-2 w-full accent-brand" /><ol className="divide-y divide-line-subtle">{data.plan.items.map((step, index) => <li key={step.id} className="flex flex-wrap items-center gap-3 py-3.5"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-label-s ${step.state === "done" ? "bg-accent" : step.state === "booked" ? "bg-brand text-on-brand" : "border border-line-strong text-tertiary"}`}>{step.state === "done" ? <PortalIcon name="check" /> : index + 1}</span><Link href={step.href} className="min-w-0 flex-1 hover:underline"><span className="block wrap-break-word text-body-l font-medium">{step.title}</span><span className="mt-0.5 block text-body-s text-secondary">{step.startsAt ? homeDate(step.startsAt, data.timezone, { dateStyle: "medium", timeStyle: "short" }) : "To be scheduled"}{step.isSynthetic && " · Synthetic example"}</span></Link><Badge tone={step.state === "booked" ? "brand" : step.state === "done" ? "success" : "neutral"}>{states[step.state]}</Badge></li>)}</ol>{data.plan.total > data.plan.items.length && <p className="text-body-s text-secondary">Showing the first {data.plan.items.length} of {data.plan.total} steps. Contact the clinic for the full plan.</p>}</>}
  </section>
);
export { TreatmentPlan };
