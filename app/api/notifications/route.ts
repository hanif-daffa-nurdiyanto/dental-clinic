import { apiSuccess, apiFailure } from "@/shared/server/api-response";
import { AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";
import { getNotifications, markNotifications, NotificationNotFound } from "@/modules/notifications/server/notification-service";

const GET = async (request: Request) => {
  try { return apiSuccess(await getNotifications(Object.fromEntries(new URL(request.url).searchParams), request.headers)); }
  catch (error) { return apiFailure(error); }
};
const PATCH = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].some((url) => new URL(url).origin === request.headers.get("origin"))) throw new AuthorizationError(403, "ORIGIN_DENIED");
    return apiSuccess(await markNotifications(await request.json().catch(() => null), request.headers));
  } catch (error) {
    if (error instanceof NotificationNotFound) return Response.json({ error: { code: "NOTIFICATION_NOT_FOUND", message: "Notification not found." } }, { status: 404, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });
    return apiFailure(error);
  }
};
export { GET, PATCH };
