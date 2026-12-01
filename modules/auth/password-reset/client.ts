import { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
const requestResetLink = (email: string) => fetchApi("/api/password-reset/request", { method: "POST", body: { email }, schema: z.object({ received: z.literal(true), demo: z.boolean() }) });
export { requestResetLink };
