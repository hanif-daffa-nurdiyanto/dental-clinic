import { z } from "zod";
import { demoKindSchema } from "@/modules/demo/contracts";
import { prepareDemoEntry } from "@/modules/demo/server/entry-service";
import { demoEntryFailure } from "@/modules/demo/server/entry-response";
import { parseInput } from "@/shared/server/api-response";

const POST = async (request: Request) => {
  try {
    const { kind } = parseInput(z.object({ kind: demoKindSchema }).strict(), await request.json().catch(() => null));
    const { data, cookie } = await prepareDemoEntry(request.headers, kind);
    return Response.json({ data }, { headers: { "Cache-Control": "private, no-store", Vary: "Cookie", ...(cookie && { "Set-Cookie": cookie }) } });
  } catch (error) { return demoEntryFailure(error); }
};

export { POST };
