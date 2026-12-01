import { z } from "zod";
import { resetDemoWorkspace, DemoWorkspaceError } from "@/modules/demo/server";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";
import { serverEnv } from "@/shared/server/env";
import { AuthorizationError } from "@/shared/server/session";

const confirmationSchema = z.object({ confirm: z.literal(true), preset: z.enum(["complete", "empty", "partial"]).optional() }).strict();
const POST = async (request: Request) => {
  try {
    if (!serverEnv.MODE_DEMO) throw new AuthorizationError(403, "DEMO_DISABLED");
    const trustedOrigins = [serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin);
    if (!trustedOrigins.includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    const input: unknown = await request.json().catch(() => null);
    const parsed = parseInput(confirmationSchema, input);
    return apiSuccess(await resetDemoWorkspace(request.headers, parsed.preset));
  } catch (error) {
    if (error instanceof DemoWorkspaceError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie", ...(error.status === 429 && { "Retry-After": "60" }) } });
    return apiFailure(error);
  }
};

export { POST };
