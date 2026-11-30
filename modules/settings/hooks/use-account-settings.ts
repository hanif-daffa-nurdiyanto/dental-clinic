"use client";

import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { fetchApi } from "@/shared/api/fetch-api";
import { ApiError } from "@/shared/api/contracts";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { accountSettingsSchema, type SettingsInput, type AccountSettings } from "../contracts";

const useAccountSettings = () => {
  const scope = useQueryScope(); const identity = usePortalIdentity();
  const key = scope ? queryKeys.resource(scope, identity?.patient?.id ?? "self", "account-settings") : ["anonymous", "account-settings"];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => fetchApi("/api/account/settings", { schema: accountSettingsSchema, signal }), enabled: Boolean(scope), staleTime: 60_000 });
  return { query, key };
};
type Changes = { kind: "profile"; personal: Extract<SettingsInput, { kind: "profile" }>["personal"] } | { kind: "reminders"; reminders: Extract<SettingsInput, { kind: "reminders" }>["reminders"] };
const useSaveSettings = (key: QueryKey) => {
  const client = useQueryClient(); const request = useRef<SettingsInput | null>(null); const flight = useRef<Promise<AccountSettings> | null>(null); const [uncertain, setUncertain] = useState(false);
  const mutation = useMutation({ mutationFn: (body: SettingsInput) => fetchApi("/api/account/settings", { method: "PATCH", body, schema: accountSettingsSchema }), retry: false });
  const submit = (changes: Changes, expectedVersion: number) => {
    if (flight.current) return flight.current;
    request.current ??= { ...changes, expectedVersion, requestKey: crypto.randomUUID() };
    const task = mutation.mutateAsync(request.current).then((record) => { request.current = null; setUncertain(false); client.setQueryData(key, record); void client.invalidateQueries(); return record; }).catch((error: unknown) => { if (error instanceof ApiError && error.status >= 400 && error.status < 500) { request.current = null; setUncertain(false); } else setUncertain(true); throw error; }).finally(() => { flight.current = null; });
    flight.current = task; return task;
  };
  return { submit, pending: mutation.isPending, uncertain, error: mutation.error instanceof Error ? mutation.error.message : "", saved: mutation.isSuccess };
};

export { useAccountSettings, useSaveSettings };
