import { z } from "zod";
import { requirePortalPatient, AuthorizationError } from "@/shared/server/session";
import { serverEnv } from "@/shared/server/env";
import { apiSuccess, parseInput } from "@/shared/server/api-response";
import { readUpload } from "@/shared/server/storage/file-validation";
import { privateFileHeaders, storageFailure } from "@/shared/server/storage/response";
import { saveAvatar, getAvatar } from "@/modules/settings/server/avatar-service";

const GET = async (request: Request) => {
  try {
    const input = parseInput(z.object({ v: z.string().uuid().optional() }).strict(), Object.fromEntries(new URL(request.url).searchParams));
    const bytes = await getAvatar(input.v, request.headers);
    return new Response(new Uint8Array(bytes), { headers: { ...privateFileHeaders, "Content-Type": "image/webp", "Content-Length": String(bytes.length) } });
  } catch (error) { return storageFailure(error); }
};
const POST = async (request: Request) => {
  try {
    if (![serverEnv.APP_URL, serverEnv.BETTER_AUTH_URL ?? serverEnv.APP_URL].map((url) => new URL(url).origin).includes(request.headers.get("origin") ?? "")) throw new AuthorizationError(403, "ORIGIN_DENIED");
    await requirePortalPatient(request.headers);
    return apiSuccess(await saveAvatar(await readUpload(request), request.headers));
  } catch (error) { return storageFailure(error); }
};

export { GET, POST };
