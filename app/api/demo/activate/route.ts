import { z } from "zod";
import { demoKindSchema } from "@/modules/demo/contracts";
import { activateDemoEntry } from "@/modules/demo/server/entry-service";
import { demoEntryFailure } from "@/modules/demo/server/entry-response";
import { apiSuccess, parseInput } from "@/shared/server/api-response";

const POST = async (request: Request) => {
  try {
    const { kind } = parseInput(z.object({ kind: demoKindSchema }).strict(), await request.json().catch(() => null));
    return apiSuccess(await activateDemoEntry(request.headers, kind));
  } catch (error) { return demoEntryFailure(error); }
};

export { POST };
