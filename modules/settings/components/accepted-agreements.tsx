"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { DownloadPdfButton } from "@/modules/documents/client";

const acceptedSchema = z.array(z.object({ id: z.string(), version: z.string(), title: z.string(), acceptedAt: z.string().datetime(), withdrawnAt: z.string().datetime().nullable() }));
const AcceptedAgreements = () => {
  const scope = useQueryScope(); const identity = usePortalIdentity();
  const query = useQuery({ queryKey: scope ? queryKeys.resource(scope, identity?.patient?.id ?? "self", "accepted-agreements") : ["anonymous", "accepted-agreements"], queryFn: ({ signal }) => fetchApi("/api/documents/agreements", { schema: acceptedSchema, signal }), enabled: Boolean(scope), staleTime: 60_000 });
  return <section aria-label="Accepted clinic agreements" className="space-y-3 py-4"><h3 className="text-label-m">Clinic agreement</h3>{!query.data && !query.isError && <p role="status" className="text-body-s text-secondary">Loading accepted agreements…</p>}{query.isError && <p role="alert" className="text-body-s text-danger-foreground">Could not load accepted agreements. <button type="button" onClick={() => void query.refetch()} className="underline">Try again</button></p>}{query.data?.length === 0 && <p className="text-body-s text-secondary">No accepted agreement recorded.</p>}{query.data?.map((row) => <div key={row.id} className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="wrap-break-word text-body-s">{row.title} · {row.version}</p><p className="mt-1 text-caption text-tertiary">Accepted {new Intl.DateTimeFormat("en-GB", { timeZone: identity?.patient?.clinic.timezone ?? "UTC", dateStyle: "long" }).format(new Date(row.acceptedAt))}{row.withdrawnAt && " · Withdrawn"}</p></div><DownloadPdfButton href={`/api/documents/agreements/${row.id}`} label="Download agreement (PDF)" size="sm" /></div>)}</section>;
};

export { AcceptedAgreements };
