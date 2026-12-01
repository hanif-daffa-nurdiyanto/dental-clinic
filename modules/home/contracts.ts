import { demoAssetSchema } from "@/modules/demo-assets/contracts";
import { z } from "zod";
import { overviewSchema } from "@/modules/dental-record/contracts";
const homeSchema = z.object({
  asOf: z.string().datetime(), timezone: z.string(), today: z.string(), firstName: z.string(), greeting: z.string(), clinicName: z.string(), clinicAsset: demoAssetSchema.nullable(), isSynthetic: z.boolean(),
  next: z.object({ id: z.string(), serviceName: z.string(), startsAt: z.string().datetime(), endsAt: z.string().datetime(), dentistName: z.string(), dentistAsset: demoAssetSchema.nullable(), cancellationDeadline: z.string().datetime(), canReschedule: z.boolean() }).nullable(),
  lastCancelled: z.object({ serviceName: z.string(), cancelledAt: z.string().datetime() }).nullable(),
  teeth: z.object({ counts: overviewSchema.shape.counts, recorded: z.number().int(), updatedAt: z.string().datetime().nullable(), lastCleaning: z.string().datetime().nullable() }),
  latestVisit: z.object({ id: z.string(), occurredAt: z.string().datetime(), authorName: z.string(), dentistNote: z.string() }).nullable(),
  health: z.object({ updatedAt: z.string().datetime(), submittedAt: z.string().datetime().nullable(), answered: z.number().int(), total: z.number().int(), skipped: z.number().int(), complete: z.boolean() }).nullable(),
  agreement: z.object({ version: z.string(), acceptedAt: z.string().datetime() }).nullable(),
  plan: z.object({ total: z.number().int(), completed: z.number().int(), items: z.array(z.object({ id: z.string(), title: z.string(), state: z.enum(["done", "booked", "planned", "cancelled", "missed", "pending"]), href: z.string(), startsAt: z.string().datetime().nullable(), isSynthetic: z.boolean() })) }),
  recentVisits: z.array(z.object({ id: z.string(), title: z.string(), occurredAt: z.string().datetime(), authorName: z.string(), isSynthetic: z.boolean() })),
  unreadCount: z.number().int().nonnegative(),
});
type HomeData = z.infer<typeof homeSchema>;
export { homeSchema };
export type { HomeData };
