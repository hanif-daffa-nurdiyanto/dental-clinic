import "server-only";
import type { z } from "zod";
import { AuthorizationError } from "./session";
import type { FieldErrors } from "../api/contracts";

class InputValidationError extends Error {
  constructor(readonly fieldErrors: FieldErrors) { super("Please check the submitted fields."); this.name = "InputValidationError"; }
}

const parseInput = <T>(schema: z.ZodType<T>, input: unknown): T => {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new InputValidationError(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path.join(".") || "form", ["Invalid value."]])));
  return parsed.data;
};
const privateHeaders = { "Cache-Control": "private, no-store", Vary: "Cookie" };
const apiSuccess = <T>(data: T) => Response.json({ data }, { headers: privateHeaders });
const apiFailure = (error: unknown) => {
  if (error instanceof AuthorizationError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: privateHeaders });
  if (error instanceof InputValidationError) return Response.json({ error: { code: "VALIDATION_ERROR", message: error.message, fieldErrors: error.fieldErrors } }, { status: 422, headers: privateHeaders });
  return Response.json({ error: { code: "INTERNAL_ERROR", message: "The request could not be completed." } }, { status: 500, headers: privateHeaders });
};

export { apiSuccess, apiFailure, parseInput, InputValidationError };
