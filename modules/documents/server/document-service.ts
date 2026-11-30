import "server-only";
import { createHash } from "node:crypto";
import { database } from "@/shared/server/database/client";
import type { Prisma, VisitSummary } from "@/shared/generated/prisma/client";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { renderPatientPdf, PdfCapacityError, type PatientPdf, type PdfSection } from "@/shared/server/pdf/render-pdf";
import { agreementSectionsSchema } from "@/modules/onboarding/agreement-contracts";
import { visitSummarySchema } from "@/modules/dental-record/visit-contracts";
import { toothStatuses } from "@/modules/dental-record/data/dental-record-data";

type DocumentKind = "record" | "visit" | "receipt" | "agreement";
type Scope = Awaited<ReturnType<typeof requirePortalPatient>>;
class DocumentMissing extends Error {}
const date = (value: Date, timezone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: timezone, dateStyle: "long", timeStyle: "short" }).format(value);
const money = (minor: number, currency: string) => new Intl.NumberFormat("en-PH", { style: "currency", currency }).format(minor / 100);
const buildDocument = async (tx: Prisma.TransactionClient, scope: Scope, kind: DocumentKind, id?: string): Promise<{ document: PatientPdf; sourceVersion: string }> => {
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  const patient = await tx.patient.findUniqueOrThrow({ where: { id: scope.patientId } });
  const clinic = await tx.clinic.findUniqueOrThrow({ where: { id: scope.clinicId } });
  const user = await tx.user.findUniqueOrThrow({ where: { id: scope.userId } });
  if (patient.onboardingStatus !== "COMPLETED" || !patient.isActive || !clinic.isActive || clinic.isDemoTemplate || patient.userId !== scope.userId) throw new AuthorizationError(403, "PATIENT_ACCESS_DISABLED");
  const sections: PdfSection[] = [];
  const document: PatientPdf = { title: "Dental record", clinic: clinic.name, patient: `${patient.firstName} ${patient.lastName}`, patientNumber: patient.patientNumber, issuedAt: date(new Date(), clinic.timezone), synthetic: user.isDemo, sections };
  if (kind === "agreement") {
    const acceptance = await tx.agreementAcceptance.findFirst({ where: { id, ...where } });
    if (!acceptance) throw new DocumentMissing();
    const agreement = await tx.agreementVersion.findFirst({ where: { id: acceptance.agreementVersionId, clinicId: scope.clinicId } });
    if (!agreement) throw new DocumentMissing();
    document.title = "Clinic agreement copy";
    sections.push({ title: agreement.title, rows: [["Document version", agreement.version], ["Accepted", date(acceptance.acceptedAt, clinic.timezone)], ["Typed signature recorded", acceptance.signedName], ["Status", acceptance.withdrawnAt ? `Withdrawn ${date(acceptance.withdrawnAt, clinic.timezone)}` : "Acceptance recorded"], ["Terms accepted", acceptance.agreedToTerms ? "Yes" : "No"], ["Examination consent", acceptance.examinationConsent ? "Yes" : "No"], ["Reminder consent", acceptance.reminderConsent ? "Yes" : "No"]] });
    for (const section of agreementSectionsSchema.parse(agreement.content)) sections.push({ title: section.title, paragraphs: [section.body] });
    sections.push({ title: "Document provenance", paragraphs: [`Published content SHA-256: ${agreement.contentHash}`, "Copy of the stored acceptance and published version. This export does not create a new agreement or digital certificate."] });
    return { document, sourceVersion: agreement.version };
  }
  const receipt = kind === "receipt" ? await tx.clinicalReceipt.findFirst({ where: { id, ...where } }) : null;
  if (kind === "receipt" && !receipt) throw new DocumentMissing();
  const visits = await tx.visitSummary.findMany({ where: { ...where, ...(kind === "visit" ? { id } : receipt ? { id: receipt.visitId } : {}) }, orderBy: [{ occurredAt: "desc" }, { id: "asc" }], take: 101 });
  if (visits.length > 100) throw new PdfCapacityError();
  if (kind !== "record" && visits.length !== 1) throw new DocumentMissing();
  const appointments = await tx.appointment.findMany({ where: { ...where, id: { in: visits.map((row) => row.appointmentId) }, status: "COMPLETED" } });
  if (appointments.length !== visits.length) throw new DocumentMissing();
  const childWhere = { ...where, visitId: { in: visits.map((row) => row.id) } };
  const treatments = await tx.clinicalTreatment.findMany({ where: childWhere, orderBy: { id: "asc" }, take: 5001 });
  const files = await tx.medicalFile.findMany({ where: childWhere, orderBy: [{ recordedAt: "desc" }, { id: "asc" }], take: 5001 });
  const prescriptions = await tx.prescription.findMany({ where: childWhere, orderBy: [{ issuedAt: "desc" }, { id: "asc" }], take: 5001 });
  const payments = await tx.clinicalPayment.findMany({ where: childWhere, orderBy: { id: "asc" }, take: 5001 });
  const receipts = await tx.clinicalReceipt.findMany({ where: childWhere, orderBy: { id: "asc" }, take: 5001 });
  const teeth = await tx.toothRecord.findMany({ where, orderBy: { number: "asc" } });
  const history = await tx.toothHistory.findMany({ where: childWhere, orderBy: [{ recordedAt: "desc" }, { id: "asc" }], take: 5001 });
  if ([treatments, files, prescriptions, payments, receipts, history].some((rows) => rows.length > 5000)) throw new PdfCapacityError();
  document.synthetic ||= visits.some((row) => row.isSynthetic) || files.some((row) => row.isSynthetic) || prescriptions.some((row) => row.isSynthetic) || payments.some((row) => row.isSynthetic) || receipts.some((row) => row.isSynthetic);
  const visitSections = (visit: VisitSummary): PdfSection[] => {
    const appointment = appointments.find((row) => row.id === visit.appointmentId)!;
    const lines = treatments.filter((row) => row.visitId === visit.id);
    const settled = payments.filter((row) => row.visitId === visit.id && row.status === "SETTLED");
    const paid = settled.reduce((sum, row) => sum + row.amountMinor, 0);
    if (lines.reduce((sum, row) => sum + row.amountMinor, 0) !== visit.totalMinor || paid > visit.totalMinor || payments.some((row) => row.visitId === visit.id && row.currency !== visit.currency)) throw new Error("Inconsistent visit billing.");
    return [
      { title: visit.title, rows: [["Visit date", date(visit.occurredAt, clinic.timezone)], ["Dentist", visit.authorName], ["Record version", String(visit.version)], ["Booking reference", appointment.reference], ["Scheduled time", `${date(appointment.startsAt, clinic.timezone)} - ${date(appointment.endsAt, clinic.timezone)}`]], paragraphs: [visit.description] },
      { title: "Treatments and charges", rows: lines.map((row) => [`${row.title} x ${row.quantity}${row.toothRecordId ? ` | Tooth ${teeth.find((tooth) => tooth.id === row.toothRecordId)?.number ?? "not recorded"}` : ""}`, money(row.amountMinor, visit.currency)] as [string, string]) },
      { title: "Payment breakdown", rows: [["Total billed", money(visit.totalMinor, visit.currency)], ["Settled payments", money(paid, visit.currency)], ["Balance", money(visit.totalMinor - paid, visit.currency)], ...payments.filter((row) => row.visitId === visit.id).map((row) => [`${row.status} | ${row.method}`, money(row.amountMinor, row.currency)] as [string, string])] },
      { title: "Dentist note", paragraphs: [visit.dentistNote || "No note recorded."] },
      { title: "Aftercare", paragraphs: visitSummarySchema.shape.aftercare.parse(visit.aftercare).map((row) => `${row.title}: ${row.description}`) },
    ];
  };
  const appendVisit = (visit: VisitSummary) => {
    const blocks = visitSections(visit);
    if (blocks[4].paragraphs?.length === 0) blocks[4].paragraphs = ["No aftercare recorded."];
    sections.push(...blocks);
    const rxLines = prescriptions.filter((row) => row.visitId === visit.id).map((row) => `${row.label}\n${row.instructions}`);
    const fileLines = files.filter((row) => row.visitId === visit.id).map((row) => `${row.label} | ${row.category} | ${date(row.recordedAt, clinic.timezone)} | ${row.storageKey ? "File recorded" : "Metadata only, no file available"}`);
    sections.push({ title: "Prescriptions", paragraphs: rxLines.length > 0 ? rxLines : ["No prescriptions recorded."] });
    sections.push({ title: "Files (metadata)", paragraphs: fileLines.length > 0 ? fileLines : ["No file metadata recorded."] });
    sections.push({ title: "Source and consent provenance", paragraphs: [`Source: ${visit.source}`, `Consent source: ${visit.consentSource} | Version: ${visit.consentVersion}`] });
  };
  if (kind === "receipt" && receipt) {
    const payment = payments.find((row) => row.id === receipt.paymentId);
    if (!payment || payment.status !== "SETTLED" || receipt.amountMinor !== payment.amountMinor || receipt.currency !== payment.currency) throw new DocumentMissing();
    document.title = "Payment receipt copy";
    sections.push({ title: `Receipt ${receipt.number}`, rows: [["Issued", date(receipt.issuedAt, clinic.timezone)], ["Payment method", payment.method], ["Receipt amount", money(receipt.amountMinor, receipt.currency)], ["Visit", visits[0].title]], paragraphs: receipt.isSynthetic ? ["Synthetic example. Not evidence of a real payment."] : [] });
    sections.push(...visitSections(visits[0]).slice(1, 3));
    return { document, sourceVersion: receipt.issuedAt.toISOString() };
  }
  if (kind === "record") {
    sections.push({ title: "Tooth chart", paragraphs: [`${teeth.length} of 32 tooth positions recorded. Unrecorded positions are not assessed as healthy.`], grid: Array.from({ length: 8 }, (_, index) => [1, 2, 3, 4].map((quadrant) => { const number = quadrant * 10 + index + 1; const tooth = teeth.find((row) => row.number === number); return `${number}: ${toothStatuses[tooth?.status ?? "unrecorded"].label}`; })) });
    sections.push({ title: "Tooth notes and history", paragraphs: [...teeth.filter((row) => row.note).map((row) => `Tooth ${row.number}: ${row.note}`), ...history.map((row) => `Tooth ${teeth.find((tooth) => tooth.id === row.toothRecordId)?.number} | ${date(row.recordedAt, clinic.timezone)} | ${row.description}`)] });
    if (visits.length === 0) sections.push({ title: "Visits", paragraphs: ["No clinical visits recorded."] });
  } else document.title = "Visit summary";
  for (const visit of visits) appendVisit(visit);
  return { document, sourceVersion: kind === "visit" ? String(visits[0].version) : new Date().toISOString() };
};
const generatePatientDocument = async (kind: DocumentKind, id: string | undefined, headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  if (kind !== "record" && (!id || !/^[A-Za-z0-9_-]{1,128}$/.test(id))) throw new DocumentMissing();
  return database.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${scope.userId}, 0))`;
    await tx.$queryRaw`SELECT id FROM patient WHERE id = ${scope.patientId} FOR SHARE`;
    const { document, sourceVersion } = await buildDocument(tx, scope, kind, id);
    const bytes = await renderPatientPdf(document);
    await tx.documentDownload.create({ data: { patientId: scope.patientId, clinicId: scope.clinicId, actorUserId: scope.userId, kind, sourceId: id ?? null, sourceVersion, checksum: createHash("sha256").update(bytes).digest("hex"), byteSize: bytes.length } });
    return { bytes, filename: `${kind}-${id ?? "dental-record"}.pdf` };
  }, { isolationLevel: "RepeatableRead", timeout: 30_000, maxWait: 5_000 });
};
const getAcceptedAgreements = async (headers: Headers) => {
  const scope = await requirePortalPatient(headers);
  return database.$transaction(async (tx) => {
    const rows = await tx.agreementAcceptance.findMany({ where: { patientId: scope.patientId, clinicId: scope.clinicId }, orderBy: [{ acceptedAt: "desc" }, { id: "asc" }] });
    const documents = await tx.agreementVersion.findMany({ where: { clinicId: scope.clinicId, id: { in: rows.map((row) => row.agreementVersionId) } } });
    return rows.map((row) => { const document = documents.find((item) => item.id === row.agreementVersionId); if (!document) throw new Error("Missing agreement version."); return { id: row.id, version: document.version, title: document.title, acceptedAt: row.acceptedAt.toISOString(), withdrawnAt: row.withdrawnAt?.toISOString() ?? null }; });
  }, { isolationLevel: "RepeatableRead" });
};

export { generatePatientDocument, getAcceptedAgreements, DocumentMissing };
export type { DocumentKind };
