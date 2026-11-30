import { healthAnswersSchema, type HealthAnswers } from "@/modules/onboarding/contracts";
import { cleanHealthAnswers, unansweredQuestions } from "@/modules/onboarding/health-contracts";
import { allergyLabels, conditionLabels, alcoholLabels, visitLabels } from "@/modules/onboarding/health-labels";
import type { HealthDraft, YesNo } from "./registration-data";

const yesNo = (value: boolean | null): YesNo => value === null ? null : value ? "Yes" : "No";
const boolean = (value: YesNo) => value === null ? null : value === "Yes";
const lookup = (labels: Record<string, string>, value: string) => Object.entries(labels).find(([, label]) => label === value)?.[0] ?? null;
const toHealthForm = (answers: HealthAnswers): HealthDraft => ({ care: yesNo(answers.underDoctorCare), surgery: yesNo(answers.hadSurgery), surgeryDetails: answers.surgeryDetails ?? "", medication: yesNo(answers.takesMedication), medicationDetails: answers.medicationDetails ?? "", allergies: answers.allergies.map((key) => allergyLabels[key]), conditions: answers.conditions.map((key) => conditionLabels[key]), smoking: yesNo(answers.smokesOrVapes), alcohol: answers.alcoholFrequency ? alcoholLabels[answers.alcoholFrequency] : "", pregnancy: yesNo(answers.pregnantOrNursing), lastVisit: answers.lastDentalVisit ? visitLabels[answers.lastDentalVisit] : "", bleeding: yesNo(answers.bleedingGums), nervous: yesNo(answers.dentalAnxiety) });
const fromHealthForm = (form: HealthDraft, skipRemaining: boolean) => {
  const answers = cleanHealthAnswers(healthAnswersSchema.parse({ underDoctorCare: boolean(form.care), hadSurgery: boolean(form.surgery), surgeryDetails: form.surgeryDetails, takesMedication: boolean(form.medication), medicationDetails: form.medicationDetails, allergies: form.allergies.map((label) => lookup(allergyLabels, label)), conditions: form.conditions.map((label) => lookup(conditionLabels, label)), smokesOrVapes: boolean(form.smoking), alcoholFrequency: lookup(alcoholLabels, form.alcohol), pregnantOrNursing: boolean(form.pregnancy), lastDentalVisit: lookup(visitLabels, form.lastVisit), bleedingGums: boolean(form.bleeding), dentalAnxiety: boolean(form.nervous) }));
  return { ...answers, skippedQuestions: skipRemaining ? unansweredQuestions(answers) : [] };
};

export { toHealthForm, fromHealthForm };
