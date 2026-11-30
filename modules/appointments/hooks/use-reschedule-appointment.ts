"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { ApiError } from "@/shared/api/contracts";
import { appointmentDetailSchema, type AppointmentDetail } from "../contracts";
import type { RescheduleAppointmentInput } from "../reschedule-contracts";

const useRescheduleAppointment = (row: AppointmentDetail, key: QueryKey) => {
  const client = useQueryClient();
  const request = useRef<RescheduleAppointmentInput | null>(null);
  const flight = useRef<Promise<AppointmentDetail> | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const mutation = useMutation({ mutationFn: (body: RescheduleAppointmentInput) => fetchApi(`/api/appointments/${encodeURIComponent(row.id)}/reschedule`, { method: "POST", body, schema: appointmentDetailSchema }), retry: false });
  const submit = (startsAt: string, dentistId: string | null) => {
    if (flight.current) return flight.current;
    request.current ??= { idempotencyKey: crypto.randomUUID(), expectedVersion: row.version, startsAt, dentistId };
    const task = mutation.mutateAsync(request.current).then((record) => {
      request.current = null; setUncertain(false);
      client.setQueryData(key, record);
      void client.invalidateQueries();
      return record;
    }).catch((error: unknown) => {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) { request.current = null; setUncertain(false); void client.invalidateQueries(); }
      else setUncertain(true);
      throw error;
    }).finally(() => { flight.current = null; });
    flight.current = task;
    return task;
  };
  return { submit, pending: mutation.isPending, uncertain, error: mutation.error instanceof Error ? mutation.error.message : "" };
};

export { useRescheduleAppointment };
