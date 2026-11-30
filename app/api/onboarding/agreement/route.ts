import { getAgreement, saveAgreement, AgreementError } from "@/modules/onboarding/server/agreement-service";
import { DraftConflictError } from "@/modules/onboarding/server/draft-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";
import { serverEnv } from "@/shared/server/env";
import { AuthorizationError } from "@/shared/server/session";

const failure = (error: unknown) => error instanceof AgreementError || error instanceof DraftConflictError
  ? Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } }) : apiFailure(error);
const GET = async (request: Request) => {
  try { return apiSuccess(await getAgreement(request.headers)); } catch (error) { return failure(error); }
};
const POST = async (request: Request) => {
  try {
    const origins = [serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((value) => new URL(value).origin);
    if (!origins.includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await saveAgreement(await request.json().catch(() => null), request.headers));
  } catch (error) { return failure(error); }
};

export { GET, POST };
