import type { z } from "zod";
import { ApiError, apiErrorSchema } from "./contracts";

type FetchApiOptions<T> = { schema: z.ZodType<T>; method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"; body?: unknown; signal?: AbortSignal; transport?: typeof fetch };

const fetchApi = async <T>(path: string, { schema, method = "GET", body, signal, transport = fetch }: FetchApiOptions<T>): Promise<T> => {
  if (!path.startsWith("/api/")) throw new ApiError(0, "INVALID_API_PATH", "A same-origin API path is required.");
  let response: Response;
  try {
    response = await transport(path, { method, credentials: "same-origin", cache: "no-store", redirect: "error", signal, headers: { Accept: "application/json", ...(body === undefined ? {} : { "Content-Type": "application/json" }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === "AbortError")) throw error;
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Please try again.");
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = apiErrorSchema.safeParse(payload);
    if (parsed.success) throw new ApiError(response.status, parsed.data.error.code, parsed.data.error.message, parsed.data.error.fieldErrors);
    throw new ApiError(response.status, response.status === 401 ? "UNAUTHENTICATED" : "HTTP_ERROR", response.status === 401 ? "Authentication required." : "The request could not be completed.");
  }
  if (!payload || typeof payload !== "object" || !("data" in payload)) throw new ApiError(502, "INVALID_RESPONSE", "The server returned an invalid response.");
  const parsed = schema.safeParse(payload.data);
  if (!parsed.success) throw new ApiError(502, "INVALID_RESPONSE", "The server returned an invalid response.");
  return parsed.data;
};

export { fetchApi };
