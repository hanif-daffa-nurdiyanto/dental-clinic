"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { ApiError } from "@/shared/api/contracts";
import { bookingReceiptSchema, type CreateBooking, type BookingReceipt } from "../create-contracts";

const useCreateBooking = () => {
  const client = useQueryClient();
  const request = useRef<CreateBooking | null>(null);
  const inFlight = useRef<Promise<BookingReceipt> | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const mutation = useMutation({ mutationFn: (body: CreateBooking) => fetchApi("/api/booking/create", { method: "POST", body, schema: bookingReceiptSchema }), retry: false });
  const submit = (input: () => Omit<CreateBooking, "idempotencyKey">) => {
    if (inFlight.current) return inFlight.current;
    request.current ??= { ...input(), idempotencyKey: crypto.randomUUID() };
    const task = mutation.mutateAsync(request.current).then((result) => {
      request.current = null; setUncertain(false);
      void client.invalidateQueries({ predicate: (query) => query.queryKey[query.queryKey.length - 1] !== "booking-catalog" });
      return result;
    }).catch((error: unknown) => {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) { request.current = null; setUncertain(false); }
      else setUncertain(true);
      if (error instanceof ApiError && error.status === 409) void client.invalidateQueries({ predicate: (query) => query.queryKey.includes("availability") });
      throw error;
    }).finally(() => { inFlight.current = null; });
    inFlight.current = task;
    return task;
  };
  return { submit, receipt: mutation.data, pending: mutation.isPending, uncertain, error: mutation.error instanceof Error ? mutation.error.message : "" };
};

export { useCreateBooking };
