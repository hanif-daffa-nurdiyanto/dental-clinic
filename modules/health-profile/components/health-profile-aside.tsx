import { Button } from "@/shared/ui";
import type { HealthProfileData } from "../contracts";
import { HealthIcon } from "./health-icon";

const HealthProfileAside = ({ data, onEdit }: { data: HealthProfileData; onEdit: (kind: "answers" | "contact") => void }) => {
  const { progress, contact } = data;
  const percent = Math.round(progress.answered / Math.max(progress.total, 1) * 100);
  return <aside aria-label="Health check progress and emergency contact" className="min-w-0 space-y-4 min-[90rem]:sticky min-[90rem]:top-25">
    <section aria-labelledby="health-progress-title" className="rounded-card border border-line bg-surface p-6"><div className="flex items-center gap-4"><div role="progressbar" aria-label="Health check answered questions" aria-valuenow={progress.answered} aria-valuemin={0} aria-valuemax={progress.total} aria-valuetext={`${progress.answered} of ${progress.total} questions answered`} style={{ background: `conic-gradient(var(--color-accent) ${percent}%,var(--color-muted) 0)` }} className="relative flex size-18 shrink-0 items-center justify-center rounded-full"><span className="absolute inset-[7px] rounded-full bg-surface" /><span className="relative text-label-m">{percent}%</span></div><div><h2 id="health-progress-title" className="text-title">{progress.remaining > 0 ? "Almost there" : "Health check complete"}</h2><p className="mt-1 text-body-s text-secondary">{progress.answered} of {progress.total} answered · {progress.remaining} remaining · {progress.skipped} skipped</p></div></div><Button variant="soft" className="mt-3.5 w-full" onClick={() => onEdit("answers")}>{progress.remaining > 0 ? "Finish health check" : "Update my answers"}<HealthIcon name="arrow" /></Button></section>
    <section aria-labelledby="health-contact-title" className="rounded-card border border-line bg-surface p-6"><div className="flex items-center justify-between gap-3"><h2 id="health-contact-title" className="text-heading-3">Emergency contact</h2><button type="button" onClick={() => onEdit("contact")} aria-label="Edit emergency contact" className="text-label-m text-brand-foreground hover:underline">Edit</button></div>{contact ? <div className="mt-3 flex items-center gap-3"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-label-m text-brand-foreground">{contact.name.trim().split(/\s+/).map((name) => name[0]).slice(0, 2).join("")}</span><div className="min-w-0"><p className="wrap-break-word text-label-m">{contact.name}</p><p className="mt-0.5 wrap-break-word text-caption text-tertiary">{contact.relationship} · {contact.phone}</p></div></div> : <p className="mt-3 text-secondary">No emergency contact provided.</p>}</section>
  </aside>;
};

export { HealthProfileAside };
