"use client";

import { useQuery } from "@tanstack/react-query";
import { useQueryScope } from "@/shared/query/query-provider";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { listQueryOptions } from "../queries/appointment-queries";

const UpcomingCount = () => {
  const scope = useQueryScope(); const identity = usePortalIdentity();
  const query = useQuery(listQueryOptions(identity?.patient ? scope : null, identity?.patient?.id ?? "self", { filter: "all", page: 1, pageSize: 10 }));
  const count = query.data?.counts.upcoming ?? 0;
  return count > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-label-s text-on-brand">{count}</span>;
};

export { UpcomingCount };
