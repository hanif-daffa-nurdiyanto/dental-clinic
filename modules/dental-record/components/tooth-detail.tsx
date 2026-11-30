"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import { toothOptions } from "../queries/record-queries";
import { toothStatuses } from "../data/dental-record-data";

const ToothDetail = ({ number }: { number: number }) => {
  const scope = useQueryScope();
  const identity = usePortalIdentity();
  const [page, setPage] = useState(1);
  const query = useQuery(
    toothOptions(scope, identity?.patient?.id ?? "self", number, page),
  );
  const data = query.data;
  return (
    <aside
      aria-labelledby="selected-tooth-title"
      className="min-w-0 space-y-4 rounded-card border border-line bg-surface p-6 min-[90rem]:sticky min-[90rem]:top-25"
    >
      <h2 id="selected-tooth-title" className="text-heading-3">
        Tooth {number}
      </h2>
      {!data ? (
        query.isError ? (
          <p role="alert">
            Could not load tooth history.{" "}
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="text-brand-foreground underline"
            >
              Try again
            </button>
          </p>
        ) : (
          <div aria-busy="true">
            <span role="status" className="sr-only">
              Loading tooth history…
            </span>
            <div
              aria-hidden="true"
              className="h-32 rounded-control bg-muted motion-safe:animate-pulse"
            />
          </div>
        )
      ) : (
        <>
          <p className="text-label-m">
            {toothStatuses[data.status ?? "unrecorded"].label}
          </p>
          <p className="whitespace-pre-wrap wrap-break-word text-secondary">
            {data.note ??
              (data.status
                ? "No additional note recorded."
                : "Your dentist has not recorded this tooth yet.")}
          </p>
          <section aria-label={`History for tooth ${number}`}>
            <h3 className="text-overline text-tertiary">HISTORY</h3>
            {data.history.length === 0 && (
              <p className="mt-2 text-body-s text-tertiary">
                No history recorded for this tooth.
              </p>
            )}
            <ol className="mt-2 divide-y divide-line-subtle">
              {data.history.map((row) => (
                <li key={row.id} className="space-y-1 py-3">
                  <p className="text-caption text-tertiary">
                    {new Intl.DateTimeFormat("en-GB", {
                      timeZone: data.timezone,
                      dateStyle: "medium",
                    }).format(new Date(row.recordedAt))}{" "}
                    · {row.authorName}
                  </p>
                  <p className="text-body-s">{row.description}</p>
                  <p className="text-caption text-secondary">
                    {toothStatuses[row.status].label}
                    {row.isSynthetic && " · Synthetic demo"}
                  </p>
                </li>
              ))}
            </ol>
            {data.pages > 1 && (
              <nav
                aria-label="Tooth history pages"
                className="mt-3 flex flex-wrap gap-3"
              >
                <Button
                  variant="secondary"
                  disabled={data.page <= 1}
                  onClick={() => setPage(data.page - 1)}
                >
                  Previous
                </Button>
                <p className="text-caption">
                  {data.page} / {data.pages}
                </p>
                <Button
                  variant="secondary"
                  disabled={data.page >= data.pages}
                  onClick={() => setPage(data.page + 1)}
                >
                  Next
                </Button>
              </nav>
            )}
          </section>
        </>
      )}
    </aside>
  );
};

export { ToothDetail };
