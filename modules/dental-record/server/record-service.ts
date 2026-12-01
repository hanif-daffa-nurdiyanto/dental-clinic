import "server-only";
import { isSyntheticExample } from "@/modules/demo-assets/server/synthetic-file";
import { ownsStorageKey } from "@/shared/server/storage/keys";
import { z } from "zod";
import { database } from "@/shared/server/database/client";
import type {
  MedicalFile,
  Prescription,
  VisitSummary,
} from "@/shared/generated/prisma/client";
import { requirePortalPatient } from "@/shared/server/session";
import { parseInput } from "@/shared/server/api-response";
import {
  toothNumberSchema,
  toothInputSchema,
  historyInputSchema,
  overviewSchema,
  historySchema,
  toothDetailSchema,
  fileSchema,
  prescriptionSchema,
} from "../contracts";

const visitDto = (visit: VisitSummary) => ({
  visitId: visit.id,
  occurredAt: visit.occurredAt.toISOString(),
  authorName: visit.authorName,
  isSynthetic: visit.isSynthetic,
});
const fileDto = (file: MedicalFile, visit: VisitSummary, demo = false) =>
  fileSchema.parse({
    kind: "files",
    id: file.id,
    ...visitDto(visit),
    isSynthetic: file.isSynthetic || visit.isSynthetic,
    label: file.label,
    category: file.category,
    mimeType: file.mimeType,
    byteSize: file.byteSize,
    recordedAt: file.recordedAt.toISOString(),
    hasStoredFile: file.storageKey !== null,
    generatedExample: demo && isSyntheticExample(file),
    downloadable: (demo && isSyntheticExample(file)) || Boolean(
      file.storageKey &&
      file.byteSize &&
      file.checksum &&
      ownsStorageKey(file.storageKey, "medical", file.clinicId, file.patientId),
    ),
  });
const prescriptionDto = (row: Prescription, visit: VisitSummary) =>
  prescriptionSchema.parse({
    kind: "prescriptions",
    id: row.id,
    ...visitDto(visit),
    isSynthetic: row.isSynthetic || visit.isSynthetic,
    label: row.label,
    instructions: row.instructions,
    issuedAt: row.issuedAt.toISOString(),
  });
const getRecordOverview = async (input: unknown, headers: Headers) => {
  parseInput(z.object({}).strict(), input);
  const scope = await requirePortalPatient(headers);
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(
    async (tx) => {
      const teeth = await tx.toothRecord.findMany({
        where,
        orderBy: { number: "asc" },
      });
      const latest = await tx.visitSummary.findFirst({
        where,
        orderBy: [{ occurredAt: "desc" }, { id: "asc" }],
      });
      const visits = await tx.visitSummary.count({ where });
      const synthetic = await tx.visitSummary.count({
        where: { ...where, isSynthetic: true },
      });
      const treatments = await tx.clinicalTreatment.count({ where });
      const files = await tx.medicalFile.count({ where });
      const prescriptions = await tx.prescription.count({ where });
      const dates = [
        ...teeth.map((row) => row.updatedAt.getTime()),
        ...(latest ? [latest.createdAt.getTime()] : []),
      ];
      return overviewSchema.parse({
        teeth: teeth.map(({ number, status }) => ({ number, status })),
        counts: {
          HEALTHY: teeth.filter((row) => row.status === "HEALTHY").length,
          FILLING: teeth.filter((row) => row.status === "FILLING").length,
          WATCH: teeth.filter((row) => row.status === "WATCH").length,
          CAVITY: teeth.filter((row) => row.status === "CAVITY").length,
          CROWN: teeth.filter((row) => row.status === "CROWN").length,
          MISSING: teeth.filter((row) => row.status === "MISSING").length,
          unrecorded: 32 - teeth.length,
        },
        totals: { treatments, files, prescriptions, visits },
        updatedAt:
          dates.length > 0 ? new Date(Math.max(...dates)).toISOString() : null,
        latestVisit: latest && {
          occurredAt: latest.occurredAt.toISOString(),
          authorName: latest.authorName,
        },
        isSynthetic: synthetic > 0,
        timezone: scope.timezone,
      });
    },
    { isolationLevel: "RepeatableRead" },
  );
};
const getRecordHistory = async (input: unknown, headers: Headers) => {
  const parsed = parseInput(historyInputSchema, input);
  const scope = await requirePortalPatient(headers);
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(
    async (tx) => {
      const total =
        parsed.tab === "treatments"
          ? await tx.clinicalTreatment.count({ where })
          : parsed.tab === "files"
            ? await tx.medicalFile.count({ where })
            : await tx.prescription.count({ where });
      const pages = Math.max(1, Math.ceil(total / parsed.pageSize));
      const page = Math.min(parsed.page, pages);
      const range = {
        skip: (page - 1) * parsed.pageSize,
        take: parsed.pageSize,
      };
      // Sequential parent lookups avoid parallel relation queries on a single pg transaction connection.
      const rows =
        parsed.tab === "treatments"
          ? await tx.clinicalTreatment.findMany({
              where,
              ...range,
              orderBy: [{ visit: { occurredAt: "desc" } }, { id: "asc" }],
            })
          : parsed.tab === "files"
            ? await tx.medicalFile.findMany({
                where,
                ...range,
                orderBy: [{ recordedAt: "desc" }, { id: "asc" }],
              })
            : await tx.prescription.findMany({
                where,
                ...range,
                orderBy: [{ issuedAt: "desc" }, { id: "asc" }],
              });
      const visits = await tx.visitSummary.findMany({
        where: { ...where, id: { in: rows.map((row) => row.visitId) } },
      });
      const teeth = await tx.toothRecord.findMany({ where });
      const items = rows.map((row) => {
        const visit = visits.find((item) => item.id === row.visitId);
        if (!visit) throw new Error("Record relation unavailable.");
        if ("unitPriceMinor" in row)
          return {
            kind: "treatments",
            id: row.id,
            ...visitDto(visit),
            title: row.title,
            description: row.description,
            toothNumber:
              teeth.find((tooth) => tooth.id === row.toothRecordId)?.number ??
              null,
            quantity: row.quantity,
            amountMinor: row.amountMinor,
            currency: visit.currency,
          };
        if ("storageKey" in row) return fileDto(row, visit, Boolean(scope.workspaceId));
        return prescriptionDto(row, visit);
      });
      return historySchema.parse({
        tab: parsed.tab,
        items,
        page,
        pageSize: parsed.pageSize,
        total,
        pages,
        timezone: scope.timezone,
      });
    },
    { isolationLevel: "RepeatableRead" },
  );
};
const getToothDetail = async (
  number: unknown,
  input: unknown,
  headers: Headers,
) => {
  const toothNumber = parseInput(toothNumberSchema, number);
  const parsed = parseInput(toothInputSchema, input);
  const scope = await requirePortalPatient(headers);
  const where = { patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(
    async (tx) => {
      const tooth = await tx.toothRecord.findFirst({
        where: { ...where, number: toothNumber },
      });
      const total = tooth
        ? await tx.toothHistory.count({
            where: { ...where, toothRecordId: tooth.id },
          })
        : 0;
      const pages = Math.max(1, Math.ceil(total / parsed.pageSize));
      const page = Math.min(parsed.page, pages);
      const rows = tooth
        ? await tx.toothHistory.findMany({
            where: { ...where, toothRecordId: tooth.id },
            orderBy: [{ recordedAt: "desc" }, { id: "asc" }],
            skip: (page - 1) * parsed.pageSize,
            take: parsed.pageSize,
          })
        : [];
      const visits = await tx.visitSummary.findMany({
        where: { ...where, id: { in: rows.map((row) => row.visitId) } },
      });
      return toothDetailSchema.parse({
        number: toothNumber,
        status: tooth?.status ?? null,
        note: tooth?.note ?? null,
        history: rows.map((row) => {
          const visit = visits.find((item) => item.id === row.visitId);
          if (!visit) throw new Error("Record relation unavailable.");
          return {
            id: row.id,
            status: row.status,
            description: row.description,
            recordedAt: row.recordedAt.toISOString(),
            ...visitDto(visit),
          };
        }),
        page,
        pageSize: parsed.pageSize,
        total,
        pages,
        timezone: scope.timezone,
      });
    },
    { isolationLevel: "RepeatableRead" },
  );
};
const getRecordMetadata = async (
  kind: "files" | "prescriptions",
  id: string,
  headers: Headers,
) => {
  const scope = await requirePortalPatient(headers);
  const where = { id, patientId: scope.patientId, clinicId: scope.clinicId };
  return database.$transaction(
    async (tx) => {
      const row =
        kind === "files"
          ? await tx.medicalFile.findFirst({ where })
          : await tx.prescription.findFirst({ where });
      if (!row) return null;
      const visit = await tx.visitSummary.findFirst({
        where: {
          id: row.visitId,
          patientId: scope.patientId,
          clinicId: scope.clinicId,
        },
      });
      if (!visit) return null;
      return "storageKey" in row
        ? fileDto(row, visit, Boolean(scope.workspaceId))
        : prescriptionDto(row, visit);
    },
    { isolationLevel: "RepeatableRead" },
  );
};

export {
  getRecordOverview,
  getRecordHistory,
  getToothDetail,
  getRecordMetadata,
  fileDto,
  prescriptionDto,
};
