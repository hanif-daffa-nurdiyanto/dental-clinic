import type { Me } from "./schemas/me-schema";

const safePortalPath = (value: unknown) => {
  if (typeof value !== "string" || value.includes("\\") || /[\u0000-\u0020]/.test(value)) return "/";
  const [pathname] = value.split(/[?#]/);
  if (["/", "/book-appointment", "/my-appointments", "/dental-record", "/dental-record/filling-may-2026", "/health-profile", "/settings"].includes(pathname)
    || /^\/my-appointments\/[a-zA-Z0-9_-]+(?:\/reschedule)?$/.test(pathname)) return value;
  return "/";
};
const postLoginPath = (me: Me, returnTo: unknown) => {
  if (!me.patient) return "/create-account";
  if (me.patient.onboardingStatus === "ACCOUNT_CREATED") return "/clinic-agreement";
  if (me.patient.onboardingStatus === "AGREEMENT_ACCEPTED") return "/health-check";
  return safePortalPath(returnTo);
};

export { safePortalPath, postLoginPath };
