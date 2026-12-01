import { z } from "zod";

const notificationKinds = z.enum(["appointment", "record", "receipt", "health"]);
const notificationListInput = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1) }).strict();
const notificationListSchema = z.object({
  items: z.array(z.object({ id: z.string(), kind: notificationKinds, title: z.string(), description: z.string(), createdAt: z.string().datetime(), readAt: z.string().datetime().nullable(), href: z.string().startsWith("/") })),
  page: z.number().int(), pages: z.number().int(), total: z.number().int(), unreadCount: z.number().int(), snapshot: z.string().datetime(), timezone: z.string(),
});
const markNotificationsSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), id: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/) }).strict(),
  z.object({ action: z.literal("read-all"), through: z.string().datetime() }).strict(),
]);
const markNotificationsResult = z.object({ unreadCount: z.number().int().nonnegative() });
export { notificationListInput, notificationListSchema, markNotificationsSchema, markNotificationsResult };
