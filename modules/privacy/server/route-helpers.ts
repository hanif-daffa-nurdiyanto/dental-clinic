import "server-only";
import { z } from "zod";
import { apiFailure, parseInput } from "@/shared/server/api-response";
import { AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";
import { PrivacyError } from "./privacy-service";
const checkPrivacyRequest = (request: Request, mutation = false) => {
  parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams));
  if (mutation && ![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].some((url) => new URL(url).origin === request.headers.get("origin"))) throw new AuthorizationError(403, "ORIGIN_DENIED");
};
const privacyFailure = (error: unknown) => error instanceof PrivacyError ? Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } }) : apiFailure(error);
export { checkPrivacyRequest, privacyFailure };
