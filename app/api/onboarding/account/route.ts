import { auth } from "@/shared/server/auth";
import { serverEnv } from "@/shared/server/env";
import { apiSuccess, apiFailure, parseInput, InputValidationError } from "@/shared/server/api-response";
import { AuthorizationError } from "@/shared/server/session";
import { accountSubmissionSchema } from "@/modules/onboarding/account-contracts";
import { registrationClinic, saveAccountProfile, RegistrationError } from "@/modules/onboarding/server/account-service";
import { DraftConflictError } from "@/modules/onboarding/server/draft-service";

const POST = async (request: Request) => {
  let authResponse: Response | undefined;
  try {
    const origins = [serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin);
    if (!origins.includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    const input = parseInput(accountSubmissionSchema, await request.json().catch(() => null));
    const session = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
    const headers = new Headers(request.headers);
    if (!session) {
      if (serverEnv.MODE_DEMO) throw new RegistrationError("DEMO_ENTRY_REQUIRED", 409, "Use the generated demo account to continue.");
      if (!input.password) throw new InputValidationError({ password: ["A password is required."] });
      await registrationClinic();
      authResponse = await auth.handler(new Request(`${serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL}/api/auth/sign-up/email`, { method: "POST", headers: request.headers, body: JSON.stringify({ email: input.email, password: input.password, name: `${input.firstName} ${input.lastName}` }) }));
      if (!authResponse.ok) {
        const failure = await authResponse.json().catch(() => ({}));
        if (String(failure.code).includes("USER_ALREADY_EXISTS")) throw new RegistrationError("EMAIL_ALREADY_EXISTS", 409, "This email is already registered. Log in to continue.");
        return Response.json({ error: { code: "SIGNUP_FAILED", message: "Could not create your account. Check the details or try again shortly." } }, { status: authResponse.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
      }
      headers.set("cookie", authResponse.headers.getSetCookie().map((value) => value.split(";")[0]).join("; "));
    }
    const response = apiSuccess(await saveAccountProfile(input, headers));
    for (const cookie of authResponse?.headers.getSetCookie() ?? []) response.headers.append("Set-Cookie", cookie);
    return response;
  } catch (error) {
    const response = error instanceof RegistrationError || error instanceof DraftConflictError
      ? Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } })
      : apiFailure(error);
    // Preserve the auth session if profile setup failed, so a retry can resume it.
    for (const cookie of authResponse?.headers.getSetCookie() ?? []) response.headers.append("Set-Cookie", cookie);
    return response;
  }
};

export { POST };
