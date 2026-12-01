import { z } from "zod";
const googleStatusSchema = z.object({ configured: z.boolean(), demo: z.boolean(), authenticated: z.boolean(), connected: z.boolean(), accountId: z.string().nullable(), canDisconnect: z.boolean() });
const googleErrorMessage = (code: string) => {
  if (["account_not_linked", "account_already_linked_to_different_user"].includes(code)) return "This email already belongs to an account. Sign in with your existing method, then connect Google from Settings. Accounts were not merged.";
  if (code === "email_does_not_match") return "Choose the Google account with the same email as your portal account.";
  if (["email_not_verified", "email_not_found"].includes(code)) return "Google must provide a verified email address to continue.";
  if (code === "access_denied") return "Google sign-in was cancelled or access was declined. You can try again.";
  return "Google sign-in could not be completed. Please try again; if it continues, check the provider configuration or contact the clinic.";
};
export { googleStatusSchema, googleErrorMessage };
