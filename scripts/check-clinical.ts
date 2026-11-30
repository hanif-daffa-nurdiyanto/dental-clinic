import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { loadEnvironment } from "./load-environment";
import { parseServerEnv } from "../shared/config/server-env";
import { assertDevelopmentMaintenanceTarget } from "../shared/config/database-maintenance";

const checkClinical = async () => {
  loadEnvironment(); assertDevelopmentMaintenanceTarget(parseServerEnv(process.env));
  const { database } = await import("../shared/server/database/client");
  const { auth } = await import("../shared/server/auth");
  const { serverEnv } = await import("../shared/server/env");
  const { createDemoWorkspace, resetDemoWorkspace } = await import("../modules/demo/server");
  const { deleteWorkspaceData } = await import("../modules/demo/server/delete-workspace");
  const origin = new URL(serverEnv.APP_URL).origin;
  const users: string[] = [];
  const scopes: Headers[] = [];
  try {
    assert.equal(serverEnv.MODE_DEMO, true);
    for (const number of [1, 2]) {
      const email = `m20-${number}-${randomUUID()}@example.invalid`;
      const response = await auth.handler(new Request(`${origin}/api/auth/sign-up/email`, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify({ email, name: "M20 synthetic patient", password: `M16!${randomUUID()}` }) }));
      assert.equal(response.status, 200);
      const user = await database.user.findUniqueOrThrow({ where: { email } }); users.push(user.id);
      await database.user.update({ where: { id: user.id }, data: { isDemo: true } });
      const headers = new Headers({ Cookie: response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ") }); scopes.push(headers);
      await createDemoWorkspace(headers);
    }
    const clinicFor = (userId: string) => database.demoWorkspace.findUniqueOrThrow({ where: { ownerUserId: userId } });
    const first = await clinicFor(users[0]); const other = await clinicFor(users[1]);
    const where = { clinicId: first.clinicId };
    const teeth = await database.toothRecord.findMany({ where });
    assert.equal(teeth.length, 32); assert.equal(new Set(teeth.map((row) => row.number)).size, 32);
    assert.equal(teeth.filter((row) => row.status === "FILLING").length, 3);
    assert.equal(teeth.filter((row) => row.status === "WATCH").length, 2); assert.equal(teeth.filter((row) => row.status === "MISSING").length, 2);
    const visits = await database.visitSummary.findMany({ where }); assert.equal(visits.length, 2);
    for (const visit of visits) {
      assert.equal(visit.isSynthetic, true); assert.ok(visit.consentVersion); assert.ok(visit.consentSource.includes("DEMO_FIXTURE"));
      const appointment = await database.appointment.findUniqueOrThrow({ where: { id: visit.appointmentId } });
      assert.equal(appointment.patientId, visit.patientId); assert.equal(appointment.clinicId, visit.clinicId); assert.equal(appointment.status, "COMPLETED");
      assert.equal(visit.occurredAt.toISOString(), appointment.completedAt?.toISOString());
      const lines = await database.clinicalTreatment.findMany({ where: { visitId: visit.id } });
      assert.equal(lines.reduce((sum, row) => sum + row.amountMinor, 0), visit.totalMinor);
      for (const row of lines) assert.equal(row.amountMinor, row.unitPriceMinor * row.quantity);
      assert.equal(await database.clinicalAudit.count({ where: { visitId: visit.id, version: visit.version } }), 1);
    }
    const files = await database.medicalFile.findMany({ where }); assert.equal(files.length, 4);
    for (const file of files) { assert.equal(file.isSynthetic, true); assert.equal(file.storageKey, null); assert.equal(file.byteSize, null); assert.equal(file.checksum, null); }
    const prescriptions = await database.prescription.findMany({ where }); assert.equal(prescriptions.length, 1); assert.equal(prescriptions[0].isSynthetic, true); assert.ok(prescriptions[0].label.includes("not valid for dispensing"));
    const payments = await database.clinicalPayment.findMany({ where });
    assert.deepEqual(payments.map((row) => row.status).sort(), ["PENDING", "SETTLED"]);
    const receipt = await database.clinicalReceipt.findFirstOrThrow({ where });
    const payment = payments.find((row) => row.id === receipt.paymentId)!;
    assert.equal(payment.status, "SETTLED"); assert.equal(receipt.amountMinor, payment.amountMinor); assert.equal(receipt.currency, payment.currency);
    const foreignVisit = await database.visitSummary.findFirstOrThrow({ where: { clinicId: other.clinicId } });
    const line = await database.clinicalTreatment.findFirstOrThrow({ where });
    const rejectsWrite = async (work: () => Promise<unknown>) => { await assert.rejects(work); };
    await rejectsWrite(() => database.clinicalTreatment.update({ where: { id: line.id }, data: { visitId: foreignVisit.id } }));
    await rejectsWrite(() => database.toothRecord.update({ where: { id: teeth[0].id }, data: { number: 19 } }));
    await rejectsWrite(() => database.medicalFile.update({ where: { id: files[0].id }, data: { storageKey: "private/example.jpg" } }));
    await rejectsWrite(() => database.$transaction(async (tx) => { await tx.clinicalTreatment.update({ where: { id: line.id }, data: { amountMinor: line.amountMinor + 1, unitPriceMinor: line.unitPriceMinor + 1 } }); }));
    const pending = payments.find((row) => row.status === "PENDING")!;
    await rejectsWrite(() => database.$transaction(async (tx) => { await tx.clinicalReceipt.create({ data: { clinicId: pending.clinicId, patientId: pending.patientId, visitId: pending.visitId, paymentId: pending.id, number: `SYNTHETIC-INVALID-${randomUUID()}`, amountMinor: pending.amountMinor, currency: pending.currency, issuedAt: new Date(), isSynthetic: true, source: "negative-check" } }); }));
    assert.equal((await database.clinicalTreatment.findUniqueOrThrow({ where: { id: line.id } })).amountMinor, line.amountMinor);
    await resetDemoWorkspace(scopes[0]);
    assert.equal(await database.visitSummary.count({ where }), 0); assert.equal(await database.toothRecord.count({ where }), 0);
    const reset = await clinicFor(users[0]); assert.notEqual(reset.clinicId, first.clinicId);
    assert.equal(await database.toothRecord.count({ where: { clinicId: reset.clinicId } }), 32);
    assert.equal(await database.visitSummary.count({ where: { clinicId: reset.clinicId } }), 2);
    assert.equal(await database.visitSummary.count({ where: { clinicId: other.clinicId } }), 2);
    console.info("Passed: 32 FDI teeth/statuses, scoped completed visits, clinical relations/audits, totals/receipt state, synthetic metadata, ownership/FDI/storage/financial constraint rejection, isolated clone/reset/cleanup.");
  } finally {
    for (const id of users) { const workspace = await database.demoWorkspace.findUnique({ where: { ownerUserId: id } }); if (workspace) await database.$transaction((tx) => deleteWorkspaceData(tx, workspace)); await database.session.deleteMany({ where: { userId: id } }); await database.user.deleteMany({ where: { id } }); }
    await database.$disconnect();
  }
};

checkClinical().catch(() => { console.error("Clinical check failed; patient payloads hidden."); process.exitCode = 1; });
