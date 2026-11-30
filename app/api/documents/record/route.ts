import { servePatientDocument } from "@/modules/documents/server/document-response";

const GET = (request: Request) => servePatientDocument(request, "record");

export { GET };
