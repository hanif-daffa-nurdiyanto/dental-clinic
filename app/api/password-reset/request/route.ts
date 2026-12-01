import { after } from "next/server";
import { APIError } from "better-auth/api";
import { z } from "zod";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";
import { serverEnv } from "@/shared/server/env";
import { AuthorizationError } from "@/shared/server/session";
import { requestReset } from "@/modules/auth/password-reset/service";
import { dispatchAuthEmails, mailConfigured } from "@/modules/auth/password-reset/mail";
const GET = (request: Request) => { try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess({ available: serverEnv.MODE_DEMO || mailConfigured(), demo: serverEnv.MODE_DEMO }); } catch (error) { return apiFailure(error); } };
const POST = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].some((url) => new URL(url).origin === request.headers.get("origin"))) throw new AuthorizationError(403, "ORIGIN_DENIED");
    const result = await requestReset(await request.json().catch(() => null), request.headers);
    after(async () => { await dispatchAuthEmails().catch(() => undefined); });
    return apiSuccess(result);
  } catch (error) {
    if (error instanceof APIError) return Response.json({ error: { code: "RESET_REQUEST_UNAVAILABLE", message: error.message } }, { status: error.statusCode, headers: { "Cache-Control": "private, no-store", Vary: "Cookie", ...(error.statusCode === 429 && { "Retry-After": "60" }) } });
    return apiFailure(error);
  }
};
export { GET, POST };
