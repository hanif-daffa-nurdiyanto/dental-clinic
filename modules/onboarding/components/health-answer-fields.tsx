import { Input, Textarea } from "@/shared/ui";
import { allergyOptions, conditionOptions, type HealthDraft } from "@/modules/auth/data/registration-data";
import { HealthCheckSection, HealthChoices, HealthQuestion } from "@/modules/auth/components/health-check-controls";

type HealthAnswerFieldsProps = {
  health: HealthDraft;
  update: <K extends keyof HealthDraft>(key: K, value: HealthDraft[K]) => void;
  toggle: (key: "allergies" | "conditions", option: string, exclusive: string) => void;
};
const HealthAnswerFields = ({ health, update, toggle }: HealthAnswerFieldsProps) => (<>
      <HealthCheckSection id="general-health" number={1} title="General health" description="4 questions">
        <HealthQuestion title="Are you currently under a doctor’s care?" description="For any ongoing condition or treatment." value={health.care} onChange={(value) => update("care", value)} />
        <HealthQuestion title="Have you been hospitalized or had surgery in the past 5 years?" description="Include overnight stays." value={health.surgery} onChange={(value) => update("surgery", value)}>{health.surgery === "Yes" && <div className="mt-4 border-l-[3px] border-accent pl-4"><Textarea label="What for, and roughly when?" value={health.surgeryDetails} onChange={(event) => update("surgeryDetails", event.target.value)} maxLength={1000} /></div>}</HealthQuestion>
        <HealthQuestion title="Are you taking any medication or supplements?" description="Prescription or over the counter." value={health.medication} onChange={(value) => update("medication", value)}>{health.medication === "Yes" && <div className="mt-4 border-l-[3px] border-accent pl-4"><Input label="Which ones?" helperText="Add each one, separated by commas." value={health.medicationDetails} onChange={(event) => update("medicationDetails", event.target.value)} maxLength={1000} /></div>}</HealthQuestion>
        <HealthQuestion title="Are you allergic to any of these?" description="Select all that apply."><HealthChoices label="Allergies" options={allergyOptions} selected={health.allergies} multiple onChange={(option) => toggle("allergies", option, "No known allergies")} /></HealthQuestion>
      </HealthCheckSection>
      <HealthCheckSection id="medical-conditions" number={2} title="Medical conditions" description="Select all that apply"><HealthQuestion title="Have you ever been diagnosed with any of these?"><HealthChoices label="Diagnosed conditions" options={conditionOptions} selected={health.conditions} multiple onChange={(option) => toggle("conditions", option, "None of these")} /></HealthQuestion></HealthCheckSection>
      <HealthCheckSection id="lifestyle" number={3} title="Lifestyle" description="3 questions"><HealthQuestion title="Do you smoke or vape?" description="Tobacco slows healing after dental work." value={health.smoking} onChange={(value) => update("smoking", value)} /><HealthQuestion title="How often do you drink alcohol?"><HealthChoices label="Alcohol frequency" options={["Never", "Occasionally", "Weekly", "Daily"]} selected={[health.alcohol]} onChange={(value) => update("alcohol", value === health.alcohol ? "" : value)} /></HealthQuestion><HealthQuestion title="Are you pregnant or nursing?" description="Skip if this doesn’t apply to you." value={health.pregnancy} onChange={(value) => update("pregnancy", value)} /></HealthCheckSection>
      <HealthCheckSection id="teeth-gums" number={4} title="Your teeth and gums" description="3 questions"><HealthQuestion title="When was your last dental visit?"><HealthChoices label="Last dental visit" options={["Within 6 months", "6–12 months ago", "1–2 years ago", "More than 2 years", "Not sure"]} selected={[health.lastVisit]} onChange={(value) => update("lastVisit", value === health.lastVisit ? "" : value)} /></HealthQuestion><HealthQuestion title="Do your gums bleed when you brush or floss?" value={health.bleeding} onChange={(value) => update("bleeding", value)} /><HealthQuestion title="Do you feel nervous about dental visits?" description="Tell us, and we’ll take extra care to keep you comfortable." value={health.nervous} onChange={(value) => update("nervous", value)} /></HealthCheckSection>
</>);

export { HealthAnswerFields };
