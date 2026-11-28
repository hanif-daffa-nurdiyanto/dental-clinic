import { getMe } from "@/modules/auth/server";
import { postLoginPath } from "@/modules/auth/redirects";
import { apiSuccess, apiFailure } from "@/shared/server/api-response";

const GET = async (request: Request) => {
  try { return apiSuccess({ path: postLoginPath(await getMe(request.headers), new URL(request.url).searchParams.get("returnTo")) }); }
  catch (error) { return apiFailure(error); }
};

export { GET };
