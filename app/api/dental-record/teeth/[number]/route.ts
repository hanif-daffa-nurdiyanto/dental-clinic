import { getToothDetail } from "@/modules/dental-record/server";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request, { params }: { params: Promise<{ number: string }> }) => {
  try { return apiSuccess(await getToothDetail((await params).number, Object.fromEntries(new URL(request.url).searchParams), request.headers)); }
  catch (error) { return apiFailure(error); }
};

export { GET };
