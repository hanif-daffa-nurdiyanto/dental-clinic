import type { ReactNode } from "react";
import type { YesNo } from "../data/registration-data";

const HealthChoices = ({ label, options, selected, onChange, multiple = false }: { label: string; options: string[]; selected: string[]; onChange: (value: string) => void; multiple?: boolean }) => (
  <div role="group" aria-label={label} className="mt-3 flex flex-wrap gap-2">{options.map((option) => <button type="button" key={option} aria-pressed={selected.includes(option)} onClick={() => onChange(option)} className={`min-h-10 rounded-control border px-4 py-2 text-button-m focus-visible:shadow-focus ${selected.includes(option) ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:bg-subtle"}`}>{option}<span className="sr-only">{multiple ? ", multiple choice" : ""}</span></button>)}</div>
);

const HealthQuestion = ({ title, description, value, onChange, children }: { title: string; description?: string; value?: YesNo; onChange?: (value: YesNo) => void; children?: ReactNode }) => (
  <div className="py-5 first:pt-0 last:pb-0"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><h3 className="text-title">{title}</h3>{description && <p className="mt-1 text-body-s text-secondary">{description}</p>}</div>{onChange && <div role="group" aria-label={title} className="flex shrink-0 gap-2">{["Yes", "No"].map((option) => <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(value === option ? null : option as YesNo)} className={`h-10 w-18 rounded-control border text-button-m ${value === option ? "border-brand bg-brand text-on-brand" : "border-line bg-surface hover:bg-subtle"}`}>{option}</button>)}</div>}</div>{children}</div>
);

const HealthCheckSection = ({ id, number, title, description, children }: { id: string; number: number; title: string; description: string; children: ReactNode }) => (
  <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-48 rounded-[24px] border border-line bg-surface p-6 sm:p-8"><div className="mb-7 flex items-center gap-3"><span className="flex size-7 items-center justify-center rounded-control-sm bg-brand-subtle text-caption text-brand-foreground">{number}</span><div><h2 id={`${id}-title`} className="text-heading-3">{title}</h2><p className="mt-0.5 text-body-s text-secondary">{description}</p></div></div><div className="divide-y divide-line-subtle">{children}</div></section>
);

export { HealthChoices, HealthQuestion, HealthCheckSection };
