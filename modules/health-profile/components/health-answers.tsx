import type { ReactNode } from "react";
import type { EditSection, HealthProfile } from "../data/health-profile-data";

type HealthAnswersProps = { profile: HealthProfile; onEdit: (section: EditSection) => void };

const AnswerRow = ({ label, answer, detail }: { label: string; answer: string; detail?: string }) => (
  <div className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:gap-5"><dt className="text-secondary">{label}</dt><dd className="min-w-0 break-words sm:max-w-[48%] sm:text-right"><p>{answer || "None reported"}</p>{detail && <p className="mt-1 text-caption text-tertiary">{detail}</p>}</dd></div>
);

const HealthAnswerSection = ({ number, title, count, onEdit, children }: { number: number; title: string; count: string; onEdit: () => void; children: ReactNode }) => (
  <section aria-labelledby={`health-section-${number}`} className="min-w-0 rounded-card border border-line bg-surface p-5 sm:p-7"><div className="mb-2 flex flex-wrap items-center gap-3"><span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-control-sm bg-brand-subtle text-caption text-brand-foreground">{number}</span><h2 id={`health-section-${number}`} className="flex-1 text-heading-3">{title}</h2><span className="text-caption text-tertiary">{count}</span><button type="button" aria-label={`Edit ${title.toLowerCase()}`} onClick={onEdit} className="text-label-m text-brand-foreground hover:underline">Edit</button></div><dl className="divide-y divide-line-subtle">{children}</dl></section>
);

const HealthAnswers = ({ profile, onEdit }: HealthAnswersProps) => (
  <div className="min-w-0 space-y-5">
    <HealthAnswerSection number={1} title="General health" count="4 of 4" onEdit={() => onEdit("general")}>
      <AnswerRow label="Under a doctor’s care" answer={profile.doctorCare} />
      <AnswerRow label="Hospitalized or surgery in the past 5 years" answer={profile.surgery} detail={profile.surgery === "Yes" ? profile.surgeryDetails : ""} />
      <AnswerRow label="Medication or supplements" answer={profile.medication} detail={profile.medication === "Yes" ? [profile.medicationName, profile.medicationFrequency.toLowerCase()].filter(Boolean).join(", ") : ""} />
      <AnswerRow label="Allergies" answer={profile.allergies} />
    </HealthAnswerSection>
    <HealthAnswerSection number={2} title="Medical conditions" count="1 of 1" onEdit={() => onEdit("conditions")}><AnswerRow label="Diagnosed conditions" answer={profile.conditions} /></HealthAnswerSection>
  </div>
);

export { HealthAnswers };
