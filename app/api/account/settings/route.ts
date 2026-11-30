import { z } from "zod";
import { getSettings, updateSettings, SettingsConflict } from "@/modules/settings/server/settings-service";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";
import { AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";

const GET = async (request: Request) => {
  try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess(await getSettings(request.headers)); }
  catch (error) { return apiFailure(error); }
};
const PATCH = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin).includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await updateSettings(await request.json().catch(() => null), request.headers));
  } catch (error) {
    if (error instanceof SettingsConflict) return Response.json({ error: { code: error.code, message: error.message } }, { status: 409, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};

export { GET, PATCH };
