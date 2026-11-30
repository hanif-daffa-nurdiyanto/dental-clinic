"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { ApiError } from "@/shared/api/contracts";
import { healthProfileDtoSchema, type UpdateHealthProfileInput } from "../contracts";

type Changes = { kind: "answers"; answers: Extract<UpdateHealthProfileInput, { kind: "answers" }>["answers"] } | { kind: "contact"; contact: Extract<UpdateHealthProfileInput, { kind: "contact" }>["contact"] };
const useUpdateHealthProfile = (expectedVersion: number, queryKey: QueryKey) => {
  const client = useQueryClient();
  const request = useRef<UpdateHealthProfileInput | null>(null);
  const flight = useRef<Promise<unknown> | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const mutation = useMutation({ mutationFn: (body: UpdateHealthProfileInput) => fetchApi("/api/health-profile", { method: "PATCH", body, schema: healthProfileDtoSchema }), retry: false });
  const submit = (changes: Changes) => {
    if (flight.current) return flight.current;
    request.current ??= { ...changes, expectedVersion, requestKey: crypto.randomUUID() };
    const task = mutation.mutateAsync(request.current).then((record) => {
      request.current = null; setUncertain(false); client.setQueryData(queryKey, record); void client.invalidateQueries();
    }).catch((error: unknown) => {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) { request.current = null; setUncertain(false); }
      else setUncertain(true);
      throw error;
    }).finally(() => { flight.current = null; });
    flight.current = task;
    return task;
  };
  return { submit, pending: mutation.isPending, uncertain, error: mutation.error instanceof Error ? mutation.error.message : "" };
};

export { useUpdateHealthProfile };
