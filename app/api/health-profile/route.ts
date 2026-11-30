import { getHealthProfile } from "@/modules/onboarding/server/health-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { return apiSuccess(await getHealthProfile(request.headers)); }
  catch (error) { return apiFailure(error); }
};

export { GET };
