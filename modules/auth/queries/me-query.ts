import { queryOptions, skipToken } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { ApiError } from "@/shared/api/contracts";
import { queryKeys, queryStaleTime, type QueryScope } from "@/shared/query/query-keys";
import { meSchema } from "../schemas/me-schema";

const meQueryOptions = (scope: QueryScope | null, discoverWorkspace = false) => queryOptions({
  queryKey: scope ? (discoverWorkspace ? queryKeys.workspace(scope) : queryKeys.me(scope)) : ["anonymous", "me"] as const,
  staleTime: queryStaleTime.profile,
  queryFn: scope ? async ({ signal }) => {
    const me = await fetchApi("/api/me", { schema: meSchema, signal });
    if (me.user.id !== scope.userId || me.session.id !== scope.sessionId || (!discoverWorkspace && me.workspaceId !== scope.workspaceId)) throw new ApiError(401, "SESSION_CHANGED", "Your session has changed. Please try again.");
    return me;
  } : skipToken,
});

export { meQueryOptions };
