import assert from "node:assert/strict";
import test from "node:test";
import { getHealthProgress, healthAnswersSchema, saveDraftSchema } from "../modules/onboarding/contracts";

test("unanswered, explicit No and None have different completion semantics", () => {
  assert.equal(getHealthProgress(healthAnswersSchema.parse({})).answered, 0);
  assert.equal(getHealthProgress(healthAnswersSchema.parse({ underDoctorCare: false, allergies: ["NONE"] })).answered, 2);
});
test("reference answers produce seven answers across four groups", () => {
  const answers = healthAnswersSchema.parse({ underDoctorCare: false, hadSurgery: true, takesMedication: true, allergies: ["PENICILLIN"], conditions: ["HIGH_BLOOD_PRESSURE"], smokesOrVapes: false, alcoholFrequency: "OCCASIONALLY" });
  const progress = getHealthProgress(answers);
  assert.equal(progress.answered, 7);
  assert.equal(progress.remaining, 4);
  assert.deepEqual(progress.groups.map((group) => group.answered), [4, 1, 2, 0]);
});
test("all eleven answers are counted, while skips are tracked separately", () => {
  const answers = healthAnswersSchema.parse({ underDoctorCare: false, hadSurgery: false, takesMedication: false, allergies: ["NONE"], conditions: ["NONE"], smokesOrVapes: false, alcoholFrequency: "NEVER", pregnantOrNursing: false, lastDentalVisit: "UNSURE", bleedingGums: false, dentalAnxiety: false });
  assert.equal(getHealthProgress(answers).answered, 11);
  const skipped = healthAnswersSchema.parse({ skippedQuestions: ["PREGNANCY"] });
  assert.equal(getHealthProgress(skipped).answered, 0);
  assert.equal(getHealthProgress(skipped).skipped, 1);
});
test("contradictory/duplicate choices and answered skips are rejected", () => {
  for (const input of [{ allergies: ["NONE", "PENICILLIN"] }, { conditions: ["ASTHMA", "ASTHMA"] }, { underDoctorCare: false, skippedQuestions: ["DOCTOR_CARE"] }]) assert.equal(healthAnswersSchema.safeParse(input).success, false);
});
test("draft account payload excludes passwords and arbitrary fields", () => {
  const base = { clinicId: "clinic", expectedVersion: null, stage: "ACCOUNT", healthData: {} };
  assert.equal(saveDraftSchema.safeParse({ ...base, accountData: { password: "never-persist" } }).success, false);
  assert.equal(saveDraftSchema.safeParse({ ...base, userId: "another-user" }).success, false);
  assert.equal(saveDraftSchema.safeParse(base).success, true);
});
