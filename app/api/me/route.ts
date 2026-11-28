import { getMe } from "@/modules/auth/server";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { return apiSuccess(await getMe(request.headers)); } catch (error) { return apiFailure(error); }
};

export { GET };
