import { z } from "zod";
import { parseInput } from "@/shared/server/api-response";
import { privateFileHeaders, storageFailure } from "@/shared/server/storage/response";
import { downloadMedicalFile } from "@/modules/dental-record/server/download-file";

const GET = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  try {
    parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams));
    const file = await downloadMedicalFile((await params).id, request.headers);
    return new Response(new Uint8Array(file.bytes), { headers: { ...privateFileHeaders, "Content-Type": file.contentType, "Content-Disposition": `attachment; filename="${file.filename}"`, "Content-Length": String(file.bytes.length) } });
  } catch (error) { return storageFailure(error); }
};

export { GET };
