import { rescheduleAppointment, RescheduleError } from "@/modules/appointments/server/reschedule-appointment";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";
import { serverEnv } from "@/shared/server/env";
import { AuthorizationError } from "@/shared/server/session";

const POST = async (request: Request, { params }: { params: Promise<{ "appointment-id": string }> }) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin).includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await rescheduleAppointment((await params)["appointment-id"], await request.json().catch(() => null), request.headers));
  } catch (error) {
    if (error instanceof RescheduleError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};

export { POST };
