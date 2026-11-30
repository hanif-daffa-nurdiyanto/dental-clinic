import { z } from "zod";
import { database } from "@/shared/server/database/client";
import { requirePortalPatient } from "@/shared/server/session";
import { apiSuccess, apiFailure, parseInput } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try {
    parseInput(z.object({}).strict(), Object.fromEntries(new URL(request.url).searchParams));
    const scope = await requirePortalPatient(request.headers);
    const row = await database.accountAvatar.findFirst({ where: { userId: scope.userId, patientId: scope.patientId, clinicId: scope.clinicId } });
    return apiSuccess({ url: row ? `/api/account/avatar?v=${row.version}` : null, version: row?.version ?? null });
  } catch (error) { return apiFailure(error); }
};

export { GET };
