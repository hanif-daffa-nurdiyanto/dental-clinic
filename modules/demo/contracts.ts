import { z } from "zod";

const demoKindSchema = z.enum(["login", "register"]);
const demoAccountSchema = z.object({ firstName: z.string(), lastName: z.string(), dateOfBirth: z.string(), mobile: z.string(), email: z.string().email() });
const demoEntrySchema = z.discriminatedUnion("active", [
  z.object({ active: z.literal(true), kind: demoKindSchema }),
  z.object({ active: z.literal(false), kind: demoKindSchema, credentials: z.object({ email: z.string().email(), password: z.string() }), account: demoAccountSchema }),
]);
const demoWorkspaceSchema = z.object({ workspaceId: z.string().nullable() });
type DemoKind = z.infer<typeof demoKindSchema>;
type DemoEntry = z.infer<typeof demoEntrySchema>;

export { demoKindSchema, demoEntrySchema, demoWorkspaceSchema };
export type { DemoKind, DemoEntry };
