"use client";
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys, queryStaleTime } from "@/shared/query/query-keys";
import { homeSchema } from "../contracts";
const useHome = () => {
  const scope = useQueryScope();
  return useQuery({ queryKey: scope ? queryKeys.resource(scope, "self", "home") : ["anonymous", "home"], queryFn: ({ signal }) => fetchApi("/api/home", { schema: homeSchema, signal }), enabled: Boolean(scope), staleTime: queryStaleTime.home });
};
export { useHome };
