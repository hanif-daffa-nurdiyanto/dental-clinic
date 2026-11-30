import { z } from "zod";
import { getAcceptedAgreements } from "@/modules/documents/server/document-service";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams)); return apiSuccess(await getAcceptedAgreements(request.headers)); }
  catch (error) { return apiFailure(error); }
};

export { GET };
