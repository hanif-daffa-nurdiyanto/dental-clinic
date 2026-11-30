import type { HealthProfile } from "../data/health-profile-data";
import { HealthIcon } from "./health-icon";

const HealthHighlights = ({ profile }: { profile: HealthProfile }) => (
  <section aria-labelledby="health-highlights-title" className="relative isolate overflow-hidden rounded-[24px] bg-[#061f1f] px-5 py-6 sm:px-7">
    <span aria-hidden="true" className="pointer-events-none absolute -top-70 -right-40 -z-10 size-[440px] rounded-full border border-brand" />
    <h2 id="health-highlights-title" className="flex items-center gap-2 text-label-m text-on-brand"><HealthIcon name="shield" />What your dentist sees first</h2>
    <dl className="mt-4 grid gap-3 md:grid-cols-3">{[
      { label: "ALLERGY", value: profile.allergies || "None reported", note: profile.allergyNote, color: "bg-danger" },
      { label: "CONDITION", value: profile.conditions || "None reported", note: profile.conditionNote, color: "bg-warning" },
      { label: "MEDICATION", value: profile.medication === "Yes" ? profile.medicationName || "Not specified" : profile.medication === "No" ? "None reported" : profile.medication, note: profile.medication === "Yes" ? profile.medicationFrequency : "", color: "bg-info" },
    ].map((item) => <div key={item.label} className="min-w-0 rounded-[16px] bg-surface px-4.5 py-4"><dt className="flex items-center gap-2 text-overline text-tertiary"><span className={`size-2 rounded-full ${item.color}`} />{item.label}</dt><dd className="mt-1 break-words text-heading-3">{item.value}</dd>{item.note && <dd className="mt-2 text-body-s text-secondary">{item.note}</dd>}</div>)}</dl>
  </section>
);

export { HealthHighlights };
