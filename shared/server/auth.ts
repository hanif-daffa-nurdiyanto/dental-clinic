import "server-only";
import { betterAuth } from "better-auth/minimal";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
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
  database: prismaAdapter(database, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128 },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
  advanced: {
    useSecureCookies: serverEnv.NODE_ENV === "production",
    cookiePrefix: "dental",
    defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: serverEnv.NODE_ENV === "production", path: "/" },
  },
  rateLimit: { enabled: true, window: 60, max: 30, customRules: { "/sign-in/email": { window: 60, max: 10 }, "/sign-up/email": { window: 60, max: 5 } } },
  logger: { disabled: true },
  hooks: { before: createAuthMiddleware(async (context) => {
    if (context.path === "/sign-up/email" && !registrationPasswordSchema.safeParse(context.body?.password).success) throw new APIError("BAD_REQUEST", { message: "Use 8–128 characters, one number and one symbol." });
  }) },
  plugins: [nextCookies()],
});

export { auth };
