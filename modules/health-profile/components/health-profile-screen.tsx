"use client";

import { useState } from "react";
import { Button } from "@/shared/ui";
import { useQuery } from "@tanstack/react-query";
import { PortalShell } from "@/modules/portal";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { healthProfileDtoSchema, getHealthProgress } from "@/modules/onboarding/health-contracts";
import { questionFields, type HealthAnswers as Answers } from "@/modules/onboarding/contracts";
import { allergyLabels, conditionLabels, alcoholLabels, visitLabels } from "@/modules/onboarding/health-labels";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { HealthProfileAside } from "./health-profile-aside";
import { HealthEditDialog } from "./health-edit-dialog";
import { HealthHighlights } from "./health-highlights";

const questionLabels = { DOCTOR_CARE: "Under a doctor’s care", SURGERY: "Hospitalized or surgery in the past 5 years", MEDICATION: "Medication or supplements", ALLERGIES: "Allergies", CONDITIONS: "Diagnosed conditions", SMOKING: "Smoke or vape", ALCOHOL: "Alcohol frequency", PREGNANCY: "Pregnant or nursing", LAST_VISIT: "Last dental visit", BLEEDING_GUMS: "Bleeding gums", DENTAL_ANXIETY: "Nervous about dental visits" };
const groups = [
  { title: "General health", keys: ["DOCTOR_CARE", "SURGERY", "MEDICATION", "ALLERGIES"] as const },
  { title: "Medical conditions", keys: ["CONDITIONS"] as const },
  { title: "Lifestyle", keys: ["SMOKING", "ALCOHOL", "PREGNANCY"] as const },
  { title: "Your teeth and gums", keys: ["LAST_VISIT", "BLEEDING_GUMS", "DENTAL_ANXIETY"] as const },
];
const answerText = (answers: Answers, key: keyof typeof questionFields) => {
  const value = answers[questionFields[key]];
  if (value === null || (Array.isArray(value) && value.length === 0)) return answers.skippedQuestions.includes(key) ? "Skipped" : "Not answered";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (key === "ALLERGIES") return answers.allergies.map((item) => allergyLabels[item]).join(", ");
  if (key === "CONDITIONS") return answers.conditions.map((item) => conditionLabels[item]).join(", ");
  if (key === "ALCOHOL") return answers.alcoholFrequency ? alcoholLabels[answers.alcoholFrequency] : "Not answered";
  return answers.lastDentalVisit ? visitLabels[answers.lastDentalVisit] : "Not answered";
};
const HealthProfileScreen = () => {
  const [editing, setEditing] = useState<"answers" | "contact" | null>(null);
  const scope = useQueryScope();
  const identity = usePortalIdentity();
  const queryKey = scope ? [...queryKeys.session(scope), "health-profile"] : ["anonymous", "health-profile"];
  const query = useQuery({ queryKey, queryFn: ({ signal }) => fetchApi("/api/health-profile", { schema: healthProfileDtoSchema, signal }), enabled: Boolean(scope), staleTime: 60_000 });
  const data = query.data;
  if (!data) return <PortalShell active="profile" title="Health profile" subtitle="What your dental team knows about your health.">{query.isError ? <p role="alert" className="p-6">Could not load your health profile. Refresh to try again.</p> : <PortalContentSkeleton variant="profile" />}</PortalShell>;
  const answers = data.answers;
  const progress = getHealthProgress(answers);
  const highlights = { doctorCare: answerText(answers, "DOCTOR_CARE"), surgery: answerText(answers, "SURGERY"), surgeryDetails: answers.surgeryDetails ?? "", medication: answerText(answers, "MEDICATION"), medicationName: answers.medicationDetails ?? "", medicationFrequency: "", allergies: answerText(answers, "ALLERGIES"), allergyNote: "", conditions: answerText(answers, "CONDITIONS"), conditionNote: "", contactName: data.contact?.name ?? "", contactRelationship: data.contact?.relationship ?? "", contactPhone: data.contact?.phone ?? "" };
  return <PortalShell active="profile" title="Health profile" subtitle="What your dental team knows about your health."><main id="main-content" className="mx-auto max-w-[1600px] space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10">
    <div><h1 className="font-editorial text-[36px] leading-[42px] tracking-[-0.02em]">Your health profile</h1><p className="mt-1 text-secondary">Last updated {new Intl.DateTimeFormat("en-GB", { timeZone: identity?.patient?.clinic.timezone ?? "Asia/Manila", dateStyle: "long" }).format(new Date(data.updatedAt))} · {progress.answered} of {progress.total} questions answered · {progress.skipped} skipped</p></div>
    <Button variant="secondary" onClick={() => setEditing("answers")}>Update my answers</Button>
    {query.isError && <p role="alert" className="text-danger-foreground">Could not refresh this profile. Showing the last loaded answers.</p>}
    <HealthHighlights profile={highlights} />
    <div className="grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_340px]"><div className="space-y-5">{groups.map((group, index) => <section key={group.title} className="rounded-card border border-line bg-surface p-5 sm:p-7"><div className="mb-2 flex items-center gap-3"><h2 className="flex-1 text-heading-3">{group.title}</h2><span className="text-caption text-tertiary">{progress.groups[index].answered} of {progress.groups[index].total}</span><button type="button" aria-label={`Edit ${group.title.toLowerCase()}`} onClick={() => setEditing("answers")} className="text-label-m text-brand-foreground hover:underline">Edit</button></div><dl className="divide-y divide-line-subtle">{group.keys.map((key) => <div key={key} className="flex flex-wrap justify-between gap-3 py-3.5"><dt className="text-secondary">{questionLabels[key]}</dt><dd className="min-w-0 wrap-break-word text-right sm:max-w-[48%]">{answerText(answers, key)}{key === "SURGERY" && answers.hadSurgery && <p className="mt-1 text-caption text-tertiary">{answers.surgeryDetails}</p>}{key === "MEDICATION" && answers.takesMedication && <p className="mt-1 text-caption text-tertiary">{answers.medicationDetails}</p>}</dd></div>)}</dl></section>)}</div>
    <HealthProfileAside data={data} onEdit={setEditing} /></div>
    {editing && <HealthEditDialog kind={editing} data={data} queryKey={queryKey} onClose={() => setEditing(null)} onReload={async () => { const result = await query.refetch(); if (result.error) throw result.error; }} />}
  </main></PortalShell>;
};

export { HealthProfileScreen };
