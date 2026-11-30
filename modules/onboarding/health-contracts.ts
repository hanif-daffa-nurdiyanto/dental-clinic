import { z } from "zod";
import { healthAnswersSchema, getHealthProgress, questionFields, questionValues, type HealthAnswers } from "./contracts";

const unansweredQuestions = (answers: HealthAnswers) => questionValues.filter((question) => {
  const value = answers[questionFields[question]];
  return Array.isArray(value) ? value.length === 0 : value === null;
});
const cleanHealthAnswers = (answers: HealthAnswers): HealthAnswers => ({ ...answers, surgeryDetails: answers.hadSurgery === true ? answers.surgeryDetails?.trim() || null : null, medicationDetails: answers.takesMedication === true ? answers.medicationDetails?.trim() || null : null });
const healthFromRecord = (record: Record<string, unknown>) => healthAnswersSchema.parse(Object.fromEntries(Object.keys(healthAnswersSchema.shape).map((key) => [key, record[key]])));
const healthInputSchema = z.object({ answers: healthAnswersSchema, expectedVersion: z.number().int().positive(), action: z.enum(["draft", "finish"]) }).strict().superRefine((input, context) => {
  if (input.action !== "finish") return;
  if (unansweredQuestions(input.answers).some((question) => !input.answers.skippedQuestions.includes(question))) context.addIssue({ code: "custom", path: ["answers"], message: "Answer or explicitly skip every question." });
  if (input.answers.hadSurgery && !input.answers.surgeryDetails?.trim()) context.addIssue({ code: "custom", path: ["answers", "surgeryDetails"], message: "Add surgery details." });
  if (input.answers.takesMedication && !input.answers.medicationDetails?.trim()) context.addIssue({ code: "custom", path: ["answers", "medicationDetails"], message: "Add medication details." });
});
const progressSchema = z.object({ answered: z.number().int(), total: z.number().int(), remaining: z.number().int(), skipped: z.number().int(), groups: z.array(z.object({ answered: z.number().int(), total: z.number().int() })) });
const healthDataSchema = z.object({ answers: healthAnswersSchema, version: z.number().int(), submittedAt: z.string().datetime().nullable(), progress: progressSchema });
const healthProfileDtoSchema = healthDataSchema.extend({ updatedAt: z.string().datetime(), contact: z.object({ name: z.string(), relationship: z.string(), phone: z.string() }).nullable() });

export { unansweredQuestions, cleanHealthAnswers, healthFromRecord, healthInputSchema, healthDataSchema, healthProfileDtoSchema, getHealthProgress };
