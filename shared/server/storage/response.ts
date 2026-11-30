import "server-only";
import { apiFailure } from "../api-response";
import { StorageError } from "./private-storage";

const privateFileHeaders = { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", "Cross-Origin-Resource-Policy": "same-origin" };
const storageFailure = (error: unknown) => error instanceof StorageError ? Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers: privateFileHeaders }) : apiFailure(error);

export { privateFileHeaders, storageFailure };
