import { z } from "zod";

const toothStatusSchema = z.enum(["HEALTHY", "FILLING", "WATCH", "CAVITY", "CROWN", "MISSING"]);
const toothNumberSchema = z.coerce.number().int().refine((number) => Math.floor(number / 10) >= 1 && Math.floor(number / 10) <= 4 && number % 10 >= 1 && number % 10 <= 8);
const pageFields = { page: z.coerce.number().int().min(1).max(10000).default(1), pageSize: z.coerce.number().int().min(1).max(50).default(10) };
const historyInputSchema = z.object({ tab: z.enum(["treatments", "files", "prescriptions"]).default("treatments"), ...pageFields }).strict();
const toothInputSchema = z.object(pageFields).strict();
const paginationFields = { page: z.number().int(), pageSize: z.number().int(), total: z.number().int(), pages: z.number().int() };
const visitFields = { visitId: z.string(), occurredAt: z.string().datetime(), authorName: z.string(), isSynthetic: z.boolean() };
const treatmentSchema = z.object({ kind: z.literal("treatments"), id: z.string(), ...visitFields, title: z.string(), description: z.string(), toothNumber: toothNumberSchema.nullable(), quantity: z.number().int(), amountMinor: z.number().int(), currency: z.string() });
const fileSchema = z.object({ kind: z.literal("files"), id: z.string(), ...visitFields, label: z.string(), category: z.string(), mimeType: z.string(), byteSize: z.number().int().nullable(), recordedAt: z.string().datetime(), hasStoredFile: z.boolean(), generatedExample: z.boolean().default(false), downloadable: z.boolean() });
const prescriptionSchema = z.object({ kind: z.literal("prescriptions"), id: z.string(), ...visitFields, label: z.string(), instructions: z.string(), issuedAt: z.string().datetime() });
const recordItemSchema = z.discriminatedUnion("kind", [treatmentSchema, fileSchema, prescriptionSchema]);
const historySchema = z.object({ tab: historyInputSchema.shape.tab, items: z.array(recordItemSchema), ...paginationFields, timezone: z.string() });
const overviewSchema = z.object({ teeth: z.array(z.object({ number: toothNumberSchema, status: toothStatusSchema })), counts: z.object({ HEALTHY: z.number(), FILLING: z.number(), WATCH: z.number(), CAVITY: z.number(), CROWN: z.number(), MISSING: z.number(), unrecorded: z.number() }), totals: z.object({ treatments: z.number(), files: z.number(), prescriptions: z.number(), visits: z.number() }), updatedAt: z.string().datetime().nullable(), latestVisit: z.object({ occurredAt: z.string().datetime(), authorName: z.string() }).nullable(), isSynthetic: z.boolean(), timezone: z.string() });
const toothDetailSchema = z.object({ number: toothNumberSchema, status: toothStatusSchema.nullable(), note: z.string().nullable(), history: z.array(z.object({ id: z.string(), status: toothStatusSchema, description: z.string(), recordedAt: z.string().datetime(), ...visitFields })), ...paginationFields, timezone: z.string() });
type RecordItem = z.infer<typeof recordItemSchema>;
type RecordOverview = z.infer<typeof overviewSchema>;
type ToothDetailData = z.infer<typeof toothDetailSchema>;
type RecordTab = z.infer<typeof historyInputSchema>["tab"];

export { toothNumberSchema, historyInputSchema, toothInputSchema, overviewSchema, historySchema, toothDetailSchema, fileSchema, prescriptionSchema };
export type { RecordItem, RecordOverview, ToothDetailData, RecordTab };
