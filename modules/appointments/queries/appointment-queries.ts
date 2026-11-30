import { queryOptions, skipToken } from "@tanstack/react-query";
import { fetchApi } from "@/shared/api/fetch-api";
import { queryKeys, type QueryScope } from "@/shared/query/query-keys";
import { appointmentListSchema } from "../contracts";

type ListFilters = { filter: "all" | "upcoming" | "completed" | "cancelled"; page: number; pageSize: number; date?: string };
const listQueryOptions = (scope: QueryScope | null, patientId: string, filters: ListFilters) => queryOptions({ queryKey: scope ? queryKeys.resource(scope, patientId, "appointments", { ...filters, date: filters.date ?? null }) : ["anonymous", "appointments"], queryFn: scope ? ({ signal }) => fetchApi(`/api/appointments?${new URLSearchParams({ filter: filters.filter, page: String(filters.page), pageSize: String(filters.pageSize), ...(filters.date && { date: filters.date }) })}`, { schema: appointmentListSchema, signal }) : skipToken, staleTime: 30_000 });

export { listQueryOptions };
