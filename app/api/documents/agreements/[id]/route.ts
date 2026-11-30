import { servePatientDocument } from "@/modules/documents/server/document-response";

const GET = async (request: Request, { params }: { params: Promise<{ id: string }> }) => servePatientDocument(request, "agreement", (await params).id);

export { GET };
