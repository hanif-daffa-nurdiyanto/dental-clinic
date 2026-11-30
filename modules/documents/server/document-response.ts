import "server-only";
import { z } from "zod";
import { parseInput, apiFailure } from "@/shared/server/api-response";
import { privateFileHeaders } from "@/shared/server/storage/response";
import { PdfCapacityError } from "@/shared/server/pdf/render-pdf";
import { generatePatientDocument, DocumentMissing, type DocumentKind } from "./document-service";

const servePatientDocument = async (request: Request, kind: DocumentKind, id?: string) => {
  try {
    parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams));
    const file = await generatePatientDocument(kind, id, request.headers);
    return new Response(new Uint8Array(file.bytes), { headers: { ...privateFileHeaders, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${file.filename}"`, "Content-Length": String(file.bytes.length) } });
  } catch (error) {
    if (error instanceof DocumentMissing) return Response.json({ error: { code: "DOCUMENT_NOT_FOUND", message: "Document not found." } }, { status: 404, headers: privateFileHeaders });
    if (error instanceof PdfCapacityError) return Response.json({ error: { code: "DOCUMENT_TOO_LARGE", message: error.message } }, { status: 413, headers: privateFileHeaders });
    return apiFailure(error);
  }
};

export { servePatientDocument };
