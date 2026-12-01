import { getHome } from "@/modules/home/server/home-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";
const GET = async (request: Request) => { try { return apiSuccess(await getHome(Object.fromEntries(new URL(request.url).searchParams), request.headers)); } catch (error) { return apiFailure(error); } };
export { GET };
