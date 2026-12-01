import "server-only";
import { betterAuth } from "better-auth/minimal";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { queueResetEmail, invalidateResetMessages } from "../../modules/auth/password-reset/mail";
import { guardGoogleAction } from "../../modules/auth/google/server";
import { captureDemoEmail, requireDemoEmailScope, authorizeDemoVerification } from "../../modules/settings/server/demo-email";
import { registrationPasswordSchema } from "../../modules/onboarding/account-contracts";
import { requireAuthEnv } from "../config/server-env";
import { database } from "./database/client";
import { serverEnv } from "./env";

const config = requireAuthEnv(serverEnv);
const auth = betterAuth({
  appName: "ToothTrackr",
  baseURL: config.baseURL,
  secret: config.secret,
  trustedOrigins: [...new Set([new URL(serverEnv.APP_URL).origin, new URL(config.baseURL).origin])],
  disabledPaths: ["/request-password-reset", "/get-access-token", "/refresh-token", "/account-info"],
  database: prismaAdapter(database, { provider: "postgresql" }),
  socialProviders: serverEnv.GOOGLE_CLIENT_ID && serverEnv.GOOGLE_CLIENT_SECRET ? { google: { clientId: serverEnv.GOOGLE_CLIENT_ID, clientSecret: serverEnv.GOOGLE_CLIENT_SECRET, prompt: "select_account", requireEmailVerification: true, mapProfileToUser: () => ({ image: "" }) } } : {},
  account: { encryptOAuthTokens: true, accountLinking: { enabled: true, disableImplicitLinking: true, allowDifferentEmails: false, allowUnlinkingAll: false, updateUserInfoOnLink: false } },
  onAPIError: { errorURL: new URL("/auth/google-error", config.baseURL).toString() },
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128, resetPasswordTokenExpiresIn: 1800, revokeSessionsOnPasswordReset: true, sendResetPassword: queueResetEmail, onPasswordReset: ({ user }) => invalidateResetMessages(user.id) },
  user: { changeEmail: { enabled: true, updateEmailWithoutVerification: false, sendChangeEmailConfirmation: (data, request) => captureDemoEmail(data, request, "current-email") } },
  emailVerification: { sendOnSignUp: false, sendOnSignIn: false, expiresIn: 15 * 60, sendVerificationEmail: (data, request) => captureDemoEmail(data, request, "new-email") },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
  advanced: {
    useSecureCookies: serverEnv.NODE_ENV === "production",
    cookiePrefix: "dental",
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: serverEnv.NODE_ENV === "production", path: "/" },
  },
  rateLimit: { enabled: true, window: 60, max: 30, customRules: { "/sign-in/email": { window: 60, max: 10 }, "/sign-up/email": { window: 60, max: 5 } } },
  logger: { disabled: true },
  hooks: { before: createAuthMiddleware(async (context) => {
    if (["/sign-in/social", "/link-social", "/unlink-account"].includes(context.path)) await guardGoogleAction(context.path, context.body, context.headers ?? new Headers());
    if (context.path === "/callback/:id" && context.params?.id === "google" && serverEnv.MODE_DEMO) {
      const session = await auth.api.getSession({ headers: context.headers ?? new Headers(), query: { disableCookieCache: true } });
      if (!session || (await database.user.findUnique({ where: { id: session.user.id }, select: { isDemo: true } }))?.isDemo) throw new APIError("FORBIDDEN", { message: "Google OAuth is disabled for demo sessions." });
    }
    if (context.path === "/sign-in/email" && typeof context.body?.email === "string") {
      const user = await database.user.findUnique({ where: { email: context.body.email.trim().toLowerCase() }, select: { portalClosedAt: true } });
      if (user?.portalClosedAt) throw new APIError("UNAUTHORIZED", { message: "Invalid email or password." });
    }
    if (context.path === "/verify-email") await authorizeDemoVerification(context.headers ?? new Headers(), context.query?.token);
    if (["/change-email", "/send-verification-email"].includes(context.path)) {
      const { user } = await requireDemoEmailScope(context.headers ?? new Headers());
      if (context.path === "/change-email" && (typeof context.body?.newEmail !== "string" || !context.body.newEmail.toLowerCase().endsWith(".invalid"))) throw new APIError("BAD_REQUEST", { message: "Use a synthetic .invalid email in demo mode." });
      if (context.path === "/send-verification-email" && context.body?.email !== user.email) throw new APIError("FORBIDDEN", { message: "Only your current email can be verified here." });
    }
    if (context.path === "/reset-password" && !registrationPasswordSchema.safeParse(context.body?.newPassword).success) throw new APIError("BAD_REQUEST", { message: "Use 8–128 characters, one number and one symbol." });
    if (context.path === "/sign-up/email" && !registrationPasswordSchema.safeParse(context.body?.password).success) throw new APIError("BAD_REQUEST", { message: "Use 8–128 characters, one number and one symbol." });
  }) },
  plugins: [nextCookies()],
});

export { auth };
