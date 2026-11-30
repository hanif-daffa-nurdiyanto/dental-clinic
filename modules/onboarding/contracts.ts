import { z } from "zod";

const allergyValues = ["PENICILLIN", "LATEX", "LOCAL_ANESTHETIC", "ASPIRIN_NSAIDS", "OTHER", "NONE"] as const;
const conditionValues = ["HIGH_BLOOD_PRESSURE", "DIABETES", "HEART_CONDITION", "ASTHMA", "BLEEDING_DISORDER", "HEPATITIS", "EPILEPSY", "THYROID_PROBLEM", "KIDNEY_DISEASE", "NONE"] as const;
const questionFields = {
  DOCTOR_CARE: "underDoctorCare", SURGERY: "hadSurgery", MEDICATION: "takesMedication", ALLERGIES: "allergies", CONDITIONS: "conditions", SMOKING: "smokesOrVapes", ALCOHOL: "alcoholFrequency", PREGNANCY: "pregnantOrNursing", LAST_VISIT: "lastDentalVisit", BLEEDING_GUMS: "bleedingGums", DENTAL_ANXIETY: "dentalAnxiety",
} as const;
const questionValues = ["DOCTOR_CARE", "SURGERY", "MEDICATION", "ALLERGIES", "CONDITIONS", "SMOKING", "ALCOHOL", "PREGNANCY", "LAST_VISIT", "BLEEDING_GUMS", "DENTAL_ANXIETY"] as const;
const unique = (items: string[]) => new Set(items).size === items.length;
const exclusiveNone = (items: string[]) => !items.includes("NONE") || items.length === 1;
const healthAnswersSchema = z.object({
  underDoctorCare: z.boolean().nullable().default(null), hadSurgery: z.boolean().nullable().default(null), surgeryDetails: z.string().max(2000).nullable().default(null),
  takesMedication: z.boolean().nullable().default(null), medicationDetails: z.string().max(2000).nullable().default(null),
  allergies: z.array(z.enum(allergyValues)).refine(unique).refine(exclusiveNone).default([]), conditions: z.array(z.enum(conditionValues)).refine(unique).refine(exclusiveNone).default([]),
  smokesOrVapes: z.boolean().nullable().default(null), alcoholFrequency: z.enum(["NEVER", "OCCASIONALLY", "WEEKLY", "DAILY"]).nullable().default(null),
  pregnantOrNursing: z.boolean().nullable().default(null), lastDentalVisit: z.enum(["WITHIN_6_MONTHS", "SIX_TO_TWELVE_MONTHS", "ONE_TO_TWO_YEARS", "OVER_TWO_YEARS", "UNSURE"]).nullable().default(null),
  bleedingGums: z.boolean().nullable().default(null), dentalAnxiety: z.boolean().nullable().default(null), skippedQuestions: z.array(z.enum(questionValues)).refine(unique).default([]),
}).strict().superRefine((answers, context) => {
  for (const question of answers.skippedQuestions) {
    const value = answers[questionFields[question]];
    if (Array.isArray(value) ? value.length > 0 : value !== null) context.addIssue({ code: "custom", path: ["skippedQuestions"], message: "An answered question cannot also be skipped." });
  }
});
type HealthAnswers = z.infer<typeof healthAnswersSchema>;
const healthQuestionGroups = [questionValues.slice(0, 4), questionValues.slice(4, 5), questionValues.slice(5, 8), questionValues.slice(8, 11)];
const getHealthProgress = (answers: HealthAnswers) => {
  const isAnswered = (question: typeof questionValues[number]) => {
    const value = answers[questionFields[question]];
    return Array.isArray(value) ? value.length > 0 : value !== null;
  };
  const answered = questionValues.filter(isAnswered).length;
  return { answered, total: questionValues.length, remaining: questionValues.length - answered, skipped: answers.skippedQuestions.length, groups: healthQuestionGroups.map((questions) => ({ answered: questions.filter(isAnswered).length, total: questions.length })) };
};
const accountDraftSchema = z.object({ firstName: z.string().max(100).optional(), lastName: z.string().max(100).optional(), dateOfBirth: z.string().max(10).optional(), mobile: z.string().max(40).optional(), email: z.string().max(254).optional() }).strict();
const agreementDraftSchema = z.object({ agreementVersionId: z.string().max(128).optional(), agreement: z.boolean().optional(), examination: z.boolean().optional(), reminders: z.boolean().optional(), signature: z.string().max(200).optional() }).strict();
const saveDraftSchema = z.object({ clinicId: z.string().min(1), expectedVersion: z.number().int().positive().nullable(), stage: z.enum(["ACCOUNT", "AGREEMENT", "HEALTH"]), accountData: accountDraftSchema.default({}), agreementData: agreementDraftSchema.default({}), healthData: healthAnswersSchema }).strict();

export { healthAnswersSchema, getHealthProgress, questionValues, questionFields, saveDraftSchema };
export type { HealthAnswers };
