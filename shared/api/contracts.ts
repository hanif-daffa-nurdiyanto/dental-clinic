import { z } from "zod";

const apiErrorSchema = z.object({ error: z.object({ code: z.string(), message: z.string(), fieldErrors: z.record(z.string(), z.array(z.string())).optional() }) });
type FieldErrors = Record<string, string[]>;

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fieldErrors?: FieldErrors) {
    super(message);
    this.name = "ApiError";
  }
}

export { ApiError, apiErrorSchema };
export type { FieldErrors };
