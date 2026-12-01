import { z } from "zod";
import { APIError } from "better-auth/api";
import { getGoogleStatus } from "@/modules/auth/google/server";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";
const GET = async (request: Request) => {
  try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess(await getGoogleStatus(request.headers)); }
  catch (error) { if (error instanceof APIError) return Response.json({ error: { code: "UNAUTHENTICATED", message: "Authentication required." } }, { status: 401, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } }); return apiFailure(error); }
};
export { GET };
