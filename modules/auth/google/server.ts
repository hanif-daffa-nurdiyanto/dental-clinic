import "server-only";
import { APIError } from "better-auth/api";
import { database } from "@/shared/server/database/client";
import { serverEnv } from "@/shared/server/env";

const googleConfigured = () => Boolean(serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET);
const getGoogleStatus = async (headers: Headers) => {
  const { auth } = await import("@/shared/server/auth");
  const session = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
  if (!session) return { configured: googleConfigured(), demo: serverEnv.MODE_DEMO, authenticated: false, connected: false, accountId: null, canDisconnect: false };
  const user = await database.user.findUniqueOrThrow({ where: { id: session.user.id }, select: { isDemo: true, portalClosedAt: true } });
  if (user.portalClosedAt) throw new APIError("UNAUTHORIZED", { message: "Authentication required." });
  const accounts = await database.account.findMany({ where: { userId: session.user.id }, select: { id: true, providerId: true, password: true } });
  const google = accounts.find((row) => row.providerId === "google");
  return { configured: googleConfigured(), demo: user.isDemo, authenticated: true, connected: Boolean(google), accountId: google?.id ?? null, canDisconnect: Boolean(google && accounts.some((row) => row.providerId === "credential" && row.password)) };
};
const guardGoogleAction = async (path: string, body: Record<string, unknown> | undefined, headers: Headers) => {
  const { auth } = await import("@/shared/server/auth");
  const session = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
  const user = session && await database.user.findUnique({ where: { id: session.user.id }, select: { isDemo: true, portalClosedAt: true } });
  if (user?.isDemo || (!session && serverEnv.MODE_DEMO)) throw new APIError("FORBIDDEN", { message: "Demo Google actions are simulations. No real Google account is connected." });
  if (user?.portalClosedAt) throw new APIError("UNAUTHORIZED", { message: "Authentication required." });
  if (path === "/sign-in/social") {
    if (session) throw new APIError("BAD_REQUEST", { message: "Use Connect in Settings to link Google to your current account." });
  } else {
    if (!session) throw new APIError("UNAUTHORIZED", { message: "Authentication required." });
    const { requirePortalPatient, AuthorizationError } = await import("@/shared/server/session");
    try { await requirePortalPatient(headers); } catch (error) {
      if (error instanceof AuthorizationError) throw new APIError(error.status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", { message: "Patient access is unavailable." });
      throw error;
    }
  }
  if (path === "/unlink-account") {
    const account = typeof body?.accountId === "string" && await database.account.findFirst({ where: { id: body.accountId, userId: session!.user.id, providerId: "google" } });
    const credential = await database.account.findFirst({ where: { userId: session!.user.id, providerId: "credential", password: { not: null } } });
    if (!account || !credential?.password) throw new APIError("BAD_REQUEST", { message: "Keep a working password sign-in before disconnecting Google." });
    return;
  }
  if (body?.provider !== "google" || body?.idToken || (Array.isArray(body?.scopes) && body.scopes.length > 0)) throw new APIError("BAD_REQUEST", { message: "Use the standard Google browser sign-in flow." });
  if (!googleConfigured()) throw new APIError("SERVICE_UNAVAILABLE", { message: "Google sign-in is not configured." });
};
export { getGoogleStatus, guardGoogleAction, googleConfigured };
