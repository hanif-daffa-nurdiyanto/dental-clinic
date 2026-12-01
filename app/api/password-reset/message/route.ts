import { z } from "zod";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";
import { getDemoResetMessage } from "@/modules/auth/password-reset/service";
const GET = async (request: Request) => { try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess(await getDemoResetMessage(request.headers)); } catch (error) { return apiFailure(error); } };
export { GET };
