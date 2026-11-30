import { getBookingAvailability } from "@/modules/booking/server/catalog-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => { try { return apiSuccess(await getBookingAvailability(Object.fromEntries(new URL(request.url).searchParams), request.headers)); } catch (error) { return apiFailure(error); } };

export { GET };
