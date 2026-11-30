import { getHealthProfile } from "@/modules/onboarding/server/health-service";
import { z } from "zod";
import { updateHealthProfile, HealthProfileConflict } from "@/modules/health-profile/server/profile-service";
import { AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess(await getHealthProfile(request.headers)); }
  catch (error) { return apiFailure(error); }
};

const PATCH = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin).includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await updateHealthProfile(await request.json().catch(() => null), request.headers));
  } catch (error) {
    if (error instanceof HealthProfileConflict) return Response.json({ error: { code: error.code, message: error.message } }, { status: 409, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};

export { GET, PATCH };
