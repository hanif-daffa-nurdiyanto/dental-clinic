import "server-only";
import { DemoWorkspaceError } from "./workspace-service";
import { apiFailure } from "@/shared/server/api-response";

const demoEntryFailure = (error: unknown) => {
  if (error instanceof DemoWorkspaceError) return Response.json({ error: { code: error.code, message: "Demo is temporarily busy. Please try again shortly." } }, { status: error.status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie", "Retry-After": "60" } });
  return apiFailure(error);
};

export { demoEntryFailure };
