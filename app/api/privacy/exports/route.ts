import { apiSuccess } from "@/shared/server/api-response";
import { getPrivacyStatus, requestExport } from "@/modules/privacy/server/privacy-service";
import { checkPrivacyRequest, privacyFailure } from "@/modules/privacy/server/route-helpers";
const GET = async (request: Request) => { try { checkPrivacyRequest(request); return apiSuccess(await getPrivacyStatus(request.headers)); } catch (error) { return privacyFailure(error); } };
const POST = async (request: Request) => { try { checkPrivacyRequest(request, true); return apiSuccess(await requestExport(await request.json().catch(() => null), request.headers)); } catch (error) { return privacyFailure(error); } };
export { GET, POST };
