import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkHealthProfile = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const { GET: read, PATCH: patch } = await import("../app/api/health-profile/route");
  const { healthAnswersSchema, getHealthProgress } = await import("../modules/onboarding/contracts");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m19-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M19 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const get = (headers = scopes[0], search = "") => read(new Request(`${origin}/api/health-profile${search}`, { headers }));
    const post = (body: unknown, headers = scopes[0], requestOrigin = origin) => patch(new Request(`${origin}/api/health-profile`, { method: "PATCH", headers: new Headers({ ...Object.fromEntries(headers), Origin: requestOrigin, "Content-Type": "application/json" }), body: JSON.stringify(body) }));
    assert.equal((await get(new Headers())).status, 401);
    assert.equal((await get(scopes[0], "?patientId=other")).status, 422);
    const response = await get(); assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "private, no-store");
    const before = (await response.json()).data;
    const otherBefore = (await (await get(scopes[1])).json()).data;
    const answers = healthAnswersSchema.parse({ ...before.answers, underDoctorCare: true, hadSurgery: false, surgeryDetails: "discard stale detail", takesMedication: true, medicationDetails: "Synthetic medication for testing", allergies: ["LATEX"], conditions: ["NONE"], smokesOrVapes: false, alcoholFrequency: "NEVER", pregnantOrNursing: false, lastDentalVisit: "WITHIN_6_MONTHS", bleedingGums: false, dentalAnxiety: false, skippedQuestions: [] });
    const body = { kind: "answers", answers, expectedVersion: before.version, requestKey: randomUUID() };
    assert.equal((await post(body, new Headers())).status, 401);
    assert.equal((await post(body, scopes[0], "https://other.invalid")).status, 403);
    assert.equal((await post({ ...body, patientId: "other" })).status, 422);
    assert.equal((await post({ ...body, answers: { ...answers, takesMedication: true, medicationDetails: " " } })).status, 422);
    assert.equal((await post({ ...body, answers: { ...answers, allergies: ["NONE", "LATEX"] } })).status, 422);
    assert.equal((await post({ ...body, answers: { ...answers, skippedQuestions: ["MEDICATION"] } })).status, 422);
    const responses = await Promise.all([post(body), post(body)]);
    for (const row of responses) assert.equal(row.status, 200);
    const saved = (await responses[0].json()).data;
    assert.equal(saved.version, before.version + 1); assert.equal(saved.answers.surgeryDetails, null);
    assert.equal(saved.answers.medicationDetails, answers.medicationDetails); assert.deepEqual(saved.progress, getHealthProgress(saved.answers));
    assert.equal(saved.submittedAt, before.submittedAt);
    assert.equal((await post({ ...body, answers: { ...answers, underDoctorCare: false } })).status, 409);
    const contactBody = { kind: "contact", expectedVersion: saved.version, requestKey: randomUUID(), contact: { name: "  Synthetic emergency contact  ", relationship: " Friend ", phone: "+63 917 555 0101" } };
    assert.equal((await post({ ...contactBody, contact: { ...contactBody.contact, phone: "not a phone" } })).status, 422);
    assert.equal((await post({ ...contactBody, expectedVersion: before.version })).status, 409);
    const contact = await post(contactBody); assert.equal(contact.status, 200); const withContact = (await contact.json()).data;
    assert.equal(withContact.contact.name, "Synthetic emergency contact"); assert.deepEqual(withContact.answers, saved.answers);
    const stale = await post({ ...body, expectedVersion: saved.version, requestKey: randomUUID() }); assert.equal(stale.status, 409);
    // Two different edits from the same version cannot overwrite each other.
    const race = await Promise.all([post({ ...contactBody, expectedVersion: withContact.version, requestKey: randomUUID(), contact: null }), post({ ...contactBody, expectedVersion: withContact.version, requestKey: randomUUID(), contact: { name: "Other synthetic contact", relationship: "Sibling", phone: "+63 917 555 0102" } })]);
    assert.deepEqual(race.map((row) => row.status).sort(), [200, 409]);
    const latest = (await (await get()).json()).data;
    const removal = await post({ kind: "contact", expectedVersion: latest.version, requestKey: randomUUID(), contact: null }); assert.equal(removal.status, 200);
    const final = (await (await get()).json()).data; assert.equal(final.contact, null);
    const replay = await post(body); assert.equal(replay.status, 200); assert.equal((await replay.json()).data.version, final.version);
    const workspace = await database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: users[0] } });
    const patient = await database.patient.findUniqueOrThrow({ where: { userId: users[0] } });
    const audit = await database.healthProfileChange.findMany({ where: { clinicId: workspace.clinicId }, orderBy: { version: "asc" } });
    assert.equal(audit.length, 4); assert.ok(audit[0].changedFields.includes("answers.medicationDetails"));
    assert.equal(audit[0].actorUserId, users[0]); assert.equal(audit[0].patientId, patient.id); assert.equal(patient.onboardingStatus, "COMPLETED");
    assert.equal(audit.filter((row) => row.requestKey === body.requestKey).length, 1);
    assert.deepEqual((await (await get(scopes[1])).json()).data, otherBefore);
    console.info("Passed: profile auth/origin/strict input, shared health validation and progress, atomic answers/contact/audit, idempotent retry, stale and concurrent edit protection, contact removal, patient isolation and persistent readback.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkHealthProfile().catch(() => { console.error("Health profile check failed; patient payloads hidden."); process.exitCode = 1; });
