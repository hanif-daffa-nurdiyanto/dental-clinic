"use client";

import { useRef } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import type { z } from "zod";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { fetchApi } from "@/shared/api/fetch-api";
import { notificationListSchema, markNotificationsSchema, markNotificationsResult } from "../contracts";

const useNotifications = (page: number) => {
  const scope = useQueryScope(); const client = useQueryClient(); const flight = useRef<Promise<void> | null>(null);
  const baseKey = scope ? queryKeys.resource(scope, "self", "notifications") : ["anonymous", "notifications"];
  const query = useQuery({ queryKey: [...baseKey, page], queryFn: ({ signal }) => fetchApi(`/api/notifications?page=${page}`, { schema: notificationListSchema, signal }), enabled: Boolean(scope), placeholderData: keepPreviousData, staleTime: 15_000 });
  const mutation = useMutation({ mutationFn: (body: z.infer<typeof markNotificationsSchema>) => fetchApi("/api/notifications", { method: "PATCH", body, schema: markNotificationsResult }), retry: false });
  const mark = (body: z.infer<typeof markNotificationsSchema>) => {
    if (flight.current) return flight.current;
    const task = mutation.mutateAsync(body).then(async () => { await Promise.all([client.invalidateQueries({ queryKey: baseKey }), scope && client.invalidateQueries({ queryKey: queryKeys.resource(scope, "self", "home") })]); }).finally(() => { flight.current = null; });
    flight.current = task; return task;
  };
  return { query, mark, ready: Boolean(scope), pending: mutation.isPending, error: mutation.error instanceof Error ? mutation.error.message : "" };
};
export { useNotifications };
