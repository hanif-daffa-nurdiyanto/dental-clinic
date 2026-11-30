import { getHealthDraft, saveHealthDraft } from "@/modules/onboarding/server/health-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";
import { DraftConflictError } from "@/modules/onboarding/server/draft-service";
import { AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";

const failure = (error: unknown) => error instanceof DraftConflictError ? Response.json({ error: { code: error.code, message: error.message } }, { status: 409, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } }) : apiFailure(error);
const GET = async (request: Request) => { try { return apiSuccess(await getHealthDraft(request.headers)); } catch (error) { return failure(error); } };
const POST = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((value) => new URL(value).origin).includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await saveHealthDraft(await request.json().catch(() => null), request.headers));
  } catch (error) { return failure(error); }
};

export { GET, POST };
