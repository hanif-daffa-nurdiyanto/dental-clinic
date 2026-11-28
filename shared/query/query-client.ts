import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "../api/contracts";

const clearSessionCache = async (client: QueryClient) => {
  try { await client.cancelQueries(); } finally { client.clear(); }
};
const shouldRetryQuery = (failureCount: number, error: unknown) => failureCount < 1 && error instanceof ApiError && (error.code === "NETWORK_ERROR" || (error.status >= 500 && error.code !== "INVALID_RESPONSE"));
const createQueryClient = ({ onUnauthorized }: { onUnauthorized?: () => void } = {}) => {
  const handleError = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) void clearSessionCache(client).then(() => onUnauthorized?.());
  };
  const client = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: { staleTime: 60_000, gcTime: 300_000, retry: shouldRetryQuery, refetchOnWindowFocus: true },
      mutations: { retry: false },
    },
  });
  return client;
};

export { createQueryClient, clearSessionCache, shouldRetryQuery };
