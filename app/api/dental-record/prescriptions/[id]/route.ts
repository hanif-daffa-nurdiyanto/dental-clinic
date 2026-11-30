import { z } from "zod";
import { getRecordMetadata } from "@/modules/dental-record/server";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";

const GET = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  try {
    parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams));
    const result = await getRecordMetadata("prescriptions", (await params).id, request.headers);
    if (!result) return Response.json({ error: { code: "RECORD_NOT_FOUND", message: "Record not found." } }, { status: 404, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiSuccess(result);
  } catch (error) { return apiFailure(error); }
};

export { GET };
