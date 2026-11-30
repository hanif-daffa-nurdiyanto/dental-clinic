"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button, Input, Textarea } from "@/shared/ui";
import { allergyOptions, conditionOptions, healthGroups, type HealthDraft } from "../data/registration-data";
import { RegistrationShell } from "./registration-shell";
import { useState } from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { healthDataSchema, healthInputSchema, getHealthProgress, unansweredQuestions } from "@/modules/onboarding/health-contracts";
import { useHealthEditor, useHealthAutosave } from "@/modules/onboarding/hooks/use-health-editor";
import { toHealthForm, fromHealthForm } from "../data/health-form";
import { HealthCheckSection, HealthChoices, HealthQuestion } from "./health-check-controls";

const HealthCheckScreen = () => {
  const scope = useQueryScope();
  const queryKey = scope ? [...queryKeys.session(scope), "health-draft"] : ["anonymous", "health-draft"];
  const query = useQuery({ queryKey, queryFn: ({ signal }) => fetchApi("/api/onboarding/health", { schema: healthDataSchema, signal }), enabled: Boolean(scope), staleTime: 60_000, refetchOnWindowFocus: false });
  if (query.isError) return <RegistrationShell step={3}><p role="alert">Could not load your health draft. Refresh to try again.</p></RegistrationShell>;
  if (!query.data) return <RegistrationShell step={3}><p role="status">Loading health check…</p></RegistrationShell>;
  return <HealthEditor data={query.data} queryKey={queryKey} />;
};
const HealthEditor = ({ data, queryKey }: { data: z.infer<typeof healthDataSchema>; queryKey: QueryKey }) => {
  const router = useRouter();
  const client = useQueryClient();
  const [health, setHealth] = useState(() => toHealthForm(data.answers));
  const [skipped, setSkipped] = useState(data.answers.skippedQuestions);
  const [navigating, setNavigating] = useState(false);
  const currentAnswers = fromHealthForm(health, false);
  const unanswered = unansweredQuestions(currentAnswers);
  const answers = { ...currentAnswers, skippedQuestions: skipped.filter((key) => unanswered.includes(key)) };
  const skipRemaining = unanswered.length > 0 && unanswered.every((key) => skipped.includes(key));
  const editor = useHealthEditor(data, queryKey);
  const dirty = useHealthAutosave(answers, editor);
  const navigate = async (path: string, finish = false) => {
    if (navigating) return;
    setNavigating(true);
    try {
      await editor.persist(answers, finish ? "finish" : "draft");
      if (finish) await client.invalidateQueries();
      router.replace(path); router.refresh();
    } catch { /* Persistence error is displayed below. */ }
    finally { setNavigating(false); }
  };
  const canFinish = healthInputSchema.safeParse({ answers, action: "finish", expectedVersion: data.version }).success;
  const update = <K extends keyof HealthDraft>(key: K, value: HealthDraft[K]) => setHealth((current) => ({ ...current, [key]: value }));
  const toggle = (key: "allergies" | "conditions", option: string, exclusive: string) => setHealth((current) => ({ ...current, [key]: current[key].includes(option) ? current[key].filter((value) => value !== option) : option === exclusive ? [option] : [...current[key].filter((value) => value !== exclusive), option] }));
  const progress = getHealthProgress(answers);
  const counts = progress.groups.map((group) => group.answered);
  const answered = counts.reduce((sum, count) => sum + count, 0);
  const incomplete = counts.findIndex((count, index) => count < healthGroups[index].total);

  return <RegistrationShell step={3} footnote="Your answers are saved automatically. Unanswered questions are only skipped with your confirmation." saveAction={<><span role="status" className="text-tertiary">{editor.error ? "Not saved" : dirty || editor.pending > 0 ? "Saving…" : "Saved"}</span><Button variant="secondary" size="sm" disabled={navigating || editor.pending > 0 || Boolean(editor.error)} onClick={() => { void navigate("/login"); }}>Save and exit</Button></>}><div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_328px]">
    <div className="min-w-0"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">A quick health check</h1><p className="mt-2 text-body-l text-secondary">Your answers help your dentist treat you safely. There are no wrong answers, and you can update them any time.</p><fieldset disabled={navigating} className="mt-6 min-w-0 space-y-5">
      <HealthCheckSection id="general-health" number={1} title="General health" description="4 questions">
        <HealthQuestion title="Are you currently under a doctor’s care?" description="For any ongoing condition or treatment." value={health.care} onChange={(value) => update("care", value)} />
        <HealthQuestion title="Have you been hospitalized or had surgery in the past 5 years?" description="Include overnight stays." value={health.surgery} onChange={(value) => update("surgery", value)}>{health.surgery === "Yes" && <div className="mt-4 border-l-[3px] border-accent pl-4"><Textarea label="What for, and roughly when?" value={health.surgeryDetails} onChange={(event) => update("surgeryDetails", event.target.value)} maxLength={1000} /></div>}</HealthQuestion>
        <HealthQuestion title="Are you taking any medication or supplements?" description="Prescription or over the counter." value={health.medication} onChange={(value) => update("medication", value)}>{health.medication === "Yes" && <div className="mt-4 border-l-[3px] border-accent pl-4"><Input label="Which ones?" helperText="Add each one, separated by commas." value={health.medicationDetails} onChange={(event) => update("medicationDetails", event.target.value)} maxLength={1000} /></div>}</HealthQuestion>
        <HealthQuestion title="Are you allergic to any of these?" description="Select all that apply."><HealthChoices label="Allergies" options={allergyOptions} selected={health.allergies} multiple onChange={(option) => toggle("allergies", option, "No known allergies")} /></HealthQuestion>
      </HealthCheckSection>
      <HealthCheckSection id="medical-conditions" number={2} title="Medical conditions" description="Select all that apply"><HealthQuestion title="Have you ever been diagnosed with any of these?"><HealthChoices label="Diagnosed conditions" options={conditionOptions} selected={health.conditions} multiple onChange={(option) => toggle("conditions", option, "None of these")} /></HealthQuestion></HealthCheckSection>
      <HealthCheckSection id="lifestyle" number={3} title="Lifestyle" description="3 questions"><HealthQuestion title="Do you smoke or vape?" description="Tobacco slows healing after dental work." value={health.smoking} onChange={(value) => update("smoking", value)} /><HealthQuestion title="How often do you drink alcohol?"><HealthChoices label="Alcohol frequency" options={["Never", "Occasionally", "Weekly", "Daily"]} selected={[health.alcohol]} onChange={(value) => update("alcohol", value === health.alcohol ? "" : value)} /></HealthQuestion><HealthQuestion title="Are you pregnant or nursing?" description="Skip if this doesn’t apply to you." value={health.pregnancy} onChange={(value) => update("pregnancy", value)} /></HealthCheckSection>
      <HealthCheckSection id="teeth-gums" number={4} title="Your teeth and gums" description="3 questions"><HealthQuestion title="When was your last dental visit?"><HealthChoices label="Last dental visit" options={["Within 6 months", "6–12 months ago", "1–2 years ago", "More than 2 years", "Not sure"]} selected={[health.lastVisit]} onChange={(value) => update("lastVisit", value === health.lastVisit ? "" : value)} /></HealthQuestion><HealthQuestion title="Do your gums bleed when you brush or floss?" value={health.bleeding} onChange={(value) => update("bleeding", value)} /><HealthQuestion title="Do you feel nervous about dental visits?" description="Tell us, and we’ll take extra care to keep you comfortable." value={health.nervous} onChange={(value) => update("nervous", value)} /></HealthCheckSection>
    </fieldset>{editor.error && <p role="alert" className="mt-4 text-danger-foreground">{editor.error}</p>}<label className="mt-6 flex items-start gap-3"><input type="checkbox" checked={skipRemaining} disabled={navigating} onChange={(event) => setSkipped(event.target.checked ? unanswered : [])} className="mt-1 size-5 accent-brand" /><span>Skip remaining unanswered questions and discuss them with my dentist. ({progress.skipped} marked to skip)</span></label>{!canFinish && <p className="mt-2 text-caption text-secondary">Answer or explicitly skip every question. Add details for surgery or medication when you select Yes.</p>}<div className="mt-7 flex flex-wrap items-center justify-between gap-4"><Link href="/clinic-agreement" onClick={(event) => { event.preventDefault(); void navigate("/clinic-agreement"); }} className="flex items-center gap-2 text-label-m text-brand-foreground"><Image src="/appointment-detail/back.svg" width={16} height={16} alt="" />Back</Link><div className="flex flex-wrap items-center gap-4"><p className="text-secondary" aria-live="polite">{11 - answered} questions left</p><Button size="lg" disabled={!canFinish || navigating || editor.pending > 0 || Boolean(editor.error)} onClick={() => { void navigate("/", true); }}>Finish and go to my portal <span aria-hidden="true">→</span></Button></div></div></div>
    <aside aria-label="Health check progress and help" className="min-w-0 space-y-4 lg:sticky lg:top-48 lg:max-h-[calc(100dvh-13.5rem)] lg:overflow-y-auto"><section className="rounded-card border border-line bg-surface p-5"><p aria-live="polite"><strong className="mr-1 text-[28px] leading-9">{answered}</strong><span className="text-secondary">of 11 answered</span></p><progress aria-label="Health check progress" max={11} value={answered} className="mt-3 h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-accent" /><nav aria-label="Health check sections" className="mt-4 space-y-1">{healthGroups.map((group, index) => <a key={group.id} href={`#${group.id}`} className={`flex items-center gap-2 rounded-control px-2.5 py-2.5 text-body-s ${index === incomplete ? "bg-brand-subtle" : "hover:bg-subtle"}`}><span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${counts[index] === group.total ? "border-accent bg-accent" : index === incomplete ? "border-line-brand" : "border-line-strong"}`}>{counts[index] === group.total && "✓"}</span><span className="flex-1">{group.title}</span><span className="text-caption text-tertiary">{counts[index]} of {group.total}</span></a>)}</nav></section><section className="rounded-card bg-accent-subtle p-5"><h2 className="flex items-center gap-2 text-label-m"><Image src="/auth/shield.svg" width={16} height={16} alt="" />Why we ask</h2><p className="mt-2 text-body-s text-secondary">Some conditions and medicines change which anesthetic or treatment is safe for you. Only your dental team sees these answers.</p></section><p className="rounded-card border border-line bg-surface p-5 text-body-s text-secondary">ⓘ &nbsp; Not sure about an answer? Skip it and tell your dentist at your visit.</p></aside>
  </div></RegistrationShell>;
};

export { HealthCheckScreen };
