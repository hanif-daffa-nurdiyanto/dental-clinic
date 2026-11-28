import { loadOnboardingDraft } from "@/modules/onboarding/server";
import { onboardingDraftDtoSchema } from "@/modules/onboarding/draft-contracts";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try {
    const draft = await loadOnboardingDraft(request.headers);
    return apiSuccess(onboardingDraftDtoSchema.parse(draft && { version: draft.version, stage: draft.stage, account: draft.accountData }));
  } catch (error) { return apiFailure(error); }
};

export { GET };
