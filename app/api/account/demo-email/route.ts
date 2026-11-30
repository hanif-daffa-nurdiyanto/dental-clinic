import { z } from "zod";
import { APIError } from "better-auth/api";
import { getDemoEmail } from "@/modules/settings/server/demo-email";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess(await getDemoEmail(request.headers)); }
  catch (error) {
    if (error instanceof APIError) return Response.json({ error: { code: "DEMO_EMAIL_UNAVAILABLE", message: "Demo email verification is unavailable for this account." } }, { status: 403, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};

export { GET };
