"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { PortalShell } from "@/modules/portal";
import { Badge, Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { fetchApi } from "@/shared/api/fetch-api";
import { visitSummarySchema, type VisitSummaryData } from "../visit-contracts";
import { DownloadPdfButton } from "@/modules/documents/client";
import { VisitSummaryContent } from "./visit-summary-content";
import { VisitSummaryAside } from "./visit-summary-aside";

const VisitSummaryScreen = ({ initial }: { initial: VisitSummaryData }) => {
  const scope = useQueryScope(); const identity = usePortalIdentity();
  const query = useQuery({ queryKey: scope ? queryKeys.resource(scope, identity?.patient?.id ?? "self", "visit-summary", { id: initial.id }) : ["anonymous", "visit-summary"], queryFn: ({ signal }) => fetchApi(`/api/dental-record/visits/${encodeURIComponent(initial.id)}`, { schema: visitSummarySchema, signal }), enabled: Boolean(scope), initialData: scope ? initial : undefined, staleTime: 60_000 });
  const visit = query.data ?? initial;
  const date = (value: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: visit.timezone }).format(new Date(value));
  return <PortalShell active="record" title="Dental record" subtitle="Visit summary"><main id="main-content" className="mx-auto max-w-[1600px] space-y-6 px-4 pt-7 pb-24 sm:px-6 xl:px-10 print:p-0"><Link href="/dental-record" className="inline-flex text-label-m text-brand-foreground hover:underline print:hidden">← Dental record</Link>{query.isError && <p role="alert" className="text-danger-foreground">Could not refresh this visit. Showing the last loaded summary.</p>}<div className="flex flex-wrap items-end justify-between gap-5"><div className="min-w-0"><p className="text-overline text-tertiary">VISIT SUMMARY</p><div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="wrap-break-word font-editorial text-[36px] leading-11 tracking-[-0.02em]">{visit.title}</h1><Badge tone="success">Completed</Badge></div><p className="mt-2 text-body-l text-secondary">{date(visit.startsAt, { dateStyle: "full" })} · {date(visit.startsAt, { timeStyle: "short" })} – {date(visit.endsAt, { timeStyle: "short" })} · {visit.authorName}</p><p className="mt-2 text-caption text-tertiary">{visit.clinicName} · {visit.timezone} · {visit.reference}</p><p className="hidden print:block">{identity?.patient?.firstName} {identity?.patient?.lastName} · {identity?.patient?.patientNumber}</p></div><div className="flex flex-wrap gap-3 print:hidden"><Button variant="secondary" onClick={() => window.print()}>Print summary</Button><DownloadPdfButton href={`/api/documents/visits/${visit.id}`} label="Download summary (PDF)" /></div></div>{visit.isSynthetic && <p role="status" className="rounded-control bg-brand-subtle p-4 text-secondary">Synthetic demo visit. Treatment, prescriptions, files, payments and receipts are examples, not real patient records.</p>}<div className="grid items-start gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_360px] print:block"><VisitSummaryContent visit={visit} /><VisitSummaryAside visit={visit} /></div></main></PortalShell>;
};

export { VisitSummaryScreen };
