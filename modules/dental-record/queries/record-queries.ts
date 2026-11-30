import { queryOptions, skipToken } from "@tanstack/react-query";
import { queryKeys, type QueryScope } from "@/shared/query/query-keys";
import { fetchApi } from "@/shared/api/fetch-api";
import { overviewSchema, historySchema, toothDetailSchema, type RecordTab } from "../contracts";

const overviewOptions = (scope: QueryScope | null, patientId: string) => queryOptions({ queryKey: scope ? queryKeys.resource(scope, patientId, "dental-record") : ["anonymous", "dental-record"], queryFn: scope ? ({ signal }) => fetchApi("/api/dental-record", { schema: overviewSchema, signal }) : skipToken, staleTime: 60_000 });
const historyOptions = (scope: QueryScope | null, patientId: string, tab: RecordTab, page: number) => queryOptions({ queryKey: scope ? queryKeys.resource(scope, patientId, "record-history", { tab, page, pageSize: 5 }) : ["anonymous", "record-history"], queryFn: scope ? ({ signal }) => fetchApi(`/api/dental-record/history?${new URLSearchParams({ tab, page: String(page), pageSize: "5" })}`, { schema: historySchema, signal }) : skipToken, staleTime: 60_000 });
const toothOptions = (scope: QueryScope | null, patientId: string, number: number, page: number) => queryOptions({ queryKey: scope ? queryKeys.resource(scope, patientId, "tooth-history", { number, page }) : ["anonymous", "tooth-history"], queryFn: scope ? ({ signal }) => fetchApi(`/api/dental-record/teeth/${number}?page=${page}&pageSize=5`, { schema: toothDetailSchema, signal }) : skipToken, staleTime: 60_000 });

export { overviewOptions, historyOptions, toothOptions };
