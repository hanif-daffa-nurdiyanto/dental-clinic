import { z } from "zod";
const exportInput = z.object({ requestKey: z.string().uuid(), password: z.string().min(1).max(128) }).strict();
const closeInput = exportInput.extend({ confirmation: z.literal("CLOSE") }).strict();
const privacyRequestSchema = z.object({ id: z.string(), kind: z.enum(["EXPORT", "CLOSE"]), status: z.enum(["READY", "EXPIRED", "CLOSED_DEMO"]), createdAt: z.string().datetime(), expiresAt: z.string().datetime().nullable(), downloadUrl: z.string().nullable() });
const privacyStatusSchema = z.object({ canCloseDemo: z.boolean(), canVerifyPassword: z.boolean().default(true), requests: z.array(privacyRequestSchema) });
export { exportInput, closeInput, privacyRequestSchema, privacyStatusSchema };
