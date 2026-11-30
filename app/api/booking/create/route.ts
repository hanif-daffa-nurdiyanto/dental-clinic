import { createBooking, BookingError } from "@/modules/booking/server/create-booking";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";
import { AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";

const POST = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin).includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await createBooking(await request.json().catch(() => null), request.headers));
  } catch (error) {
    if (error instanceof BookingError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};

export { POST };
