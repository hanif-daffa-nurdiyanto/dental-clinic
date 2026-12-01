import { downloadExport } from "@/modules/privacy/server/privacy-service";
import { checkPrivacyRequest, privacyFailure } from "@/modules/privacy/server/route-helpers";
const GET = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  try {
    checkPrivacyRequest(request); const { id } = await params;
    const text = await downloadExport(id, request.headers);
    return new Response(text, { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="patient-data.json"', "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox", "Cross-Origin-Resource-Policy": "same-origin" } });
  } catch (error) { return privacyFailure(error); }
};
export { GET };
