import { getRecordOverview } from "@/modules/dental-record/server";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { return apiSuccess(await getRecordOverview(Object.fromEntries(new URL(request.url).searchParams), request.headers)); }
  catch (error) { return apiFailure(error); }
};

export { GET };
