import { getBookingCatalog } from "@/modules/booking/server/catalog-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => { try { return apiSuccess(await getBookingCatalog(request.headers)); } catch (error) { return apiFailure(error); } };

export { GET };
