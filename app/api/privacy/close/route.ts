import { apiSuccess } from "@/shared/server/api-response";
import { closeAccount } from "@/modules/privacy/server/privacy-service";
import { checkPrivacyRequest, privacyFailure } from "@/modules/privacy/server/route-helpers";
const POST = async (request: Request) => { try { checkPrivacyRequest(request, true); return apiSuccess(await closeAccount(await request.json().catch(() => null), request.headers)); } catch (error) { return privacyFailure(error); } };
export { POST };
