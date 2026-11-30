import { getRescheduleAvailability } from "@/modules/appointments/server/reschedule-availability";
import { RescheduleError } from "@/modules/appointments/server/reschedule-appointment";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request, { params }: { params: Promise<{ "appointment-id": string }> }) => {
  try {
    return apiSuccess(await getRescheduleAvailability((await params)["appointment-id"], Object.fromEntries(new URL(request.url).searchParams), request.headers));
  } catch (error) {
    if (error instanceof RescheduleError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};

export { GET };
