import { getAppointments } from "@/modules/appointments/server/appointment-service";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => { try { return apiSuccess(await getAppointments(Object.fromEntries(new URL(request.url).searchParams), request.headers)); } catch (error) { return apiFailure(error); } };

export { GET };
