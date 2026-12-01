"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import type { RecordItem, RecordOverview, RecordTab } from "../contracts";
import { historyOptions } from "../queries/record-queries";
import { recordTabs } from "../data/dental-record-data";

type RecordHistoryProps = {
  selection: { tab: RecordTab; page: number };
  totals: RecordOverview["totals"];
  onChange: (selection: { tab: RecordTab; page: number }) => void;
  onView: (item: RecordItem) => void;
};
const RecordHistory = ({
  selection,
  totals,
  onChange,
  onView,
}: RecordHistoryProps) => {
  const scope = useQueryScope();
  const identity = usePortalIdentity();
  const query = useQuery(
    historyOptions(
      scope,
      identity?.patient?.id ?? "self",
      selection.tab,
      selection.page,
    ),
  );
  const data = query.data;
  const date = (value: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: data?.timezone ?? "UTC",
      dateStyle: "medium",
    }).format(new Date(value));
  return (
    <section
      aria-label="Dental record history"
      className="min-w-0 rounded-card border border-line bg-surface p-5 sm:p-7"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Record categories"
          className="relative flex max-w-full gap-1 overflow-x-auto"
        >
          {recordTabs.map((item, index) => (
            <button
              key={item.id}
              id={`tab-${item.id}`}
              role="tab"
              type="button"
              aria-selected={selection.tab === item.id}
              aria-controls="record-panel"
              tabIndex={selection.tab === item.id ? 0 : -1}
              onClick={() => onChange({ tab: item.id, page: 1 })}
              onKeyDown={(event) => {
                const next =
                  event.key === "ArrowRight"
                    ? (index + 1) % recordTabs.length
                    : event.key === "ArrowLeft"
                      ? (index + recordTabs.length - 1) % recordTabs.length
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? recordTabs.length - 1
                          : -1;
                if (next < 0) return;
                event.preventDefault();
                onChange({ tab: recordTabs[next].id, page: 1 });
                document.getElementById(`tab-${recordTabs[next].id}`)?.focus();
              }}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-control px-3 text-label-m ${selection.tab === item.id ? "bg-brand-subtle text-brand-foreground" : "text-secondary hover:bg-subtle"}`}
            >
              {item.label}
              <span className="text-caption text-tertiary">
                {totals[item.id]}
              </span>
            </button>
          ))}
        </div>
        <p className="text-body-s text-tertiary">
          {totals.visits} recorded visits
        </p>
      </div>
      <div
        id="record-panel"
        role="tabpanel"
        aria-labelledby={`tab-${selection.tab}`}
        tabIndex={0}
        className="outline-line-brand"
      >
        {query.isError && (
          <p role="alert" className="mb-3 text-danger-foreground">
            Could not refresh this history.{" "}
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="underline"
            >
              Try again
            </button>
          </p>
        )}
        {!data && !query.isError && (
          <div aria-busy="true">
            <p role="status" className="sr-only">
              Loading record history…
            </p>
            <div
              aria-hidden="true"
              className="space-y-4 motion-safe:animate-pulse"
            >
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-20 rounded-control bg-muted" />
              ))}
            </div>
          </div>
        )}
        {data && (
          <>
            {data.items.length === 0 && (
              <div className="rounded-tile bg-app px-5 py-10 text-center">
                <h3 className="text-heading-3">
                  No {selection.tab === "files" ? "files" : selection.tab}{" "}
                  recorded
                </h3>
                <p className="mt-2 text-secondary">
                  Your clinic has not added any entries in this category.
                </p>
              </div>
            )}
            {data.items.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-160 text-left">
                  <caption className="sr-only">
                    {recordTabs.find((tab) => tab.id === selection.tab)?.label}{" "}
                    history
                  </caption>
                  <thead className="border-b border-line text-caption text-tertiary">
                    <tr>
                      {["Date", "Record", "Dentist", "Details", ""].map(
                        (label, index) => (
                          <th
                            key={index}
                            scope="col"
                            className="px-3 py-3 font-medium first:pl-0 last:pr-0"
                          >
                            {label || (
                              <span className="sr-only">View record</span>
                            )}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-subtle">
                    {data.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-5 pr-3 whitespace-nowrap">
                          {date(
                            item.kind === "files"
                              ? item.recordedAt
                              : item.kind === "prescriptions"
                                ? item.issuedAt
                                : item.occurredAt,
                          )}
                        </td>
                        <td className="px-3 py-5">
                          <p className="font-medium">
                            {item.kind === "treatments"
                              ? item.title
                              : item.label}
                          </p>
                          {item.kind === "treatments" && (
                            <p className="mt-0.5 text-body-s text-secondary">
                              {item.description}
                            </p>
                          )}
                          {item.isSynthetic && (
                            <p className="mt-1 text-caption text-tertiary">
                              Synthetic demo
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-5">{item.authorName}</td>
                        <td className="px-3 py-5 text-body-s">
                          {item.kind === "treatments" ? (
                            <>
                              {item.toothNumber
                                ? `Tooth ${item.toothNumber}`
                                : "Whole visit"}
                              <br />
                              {new Intl.NumberFormat("en-PH", {
                                style: "currency",
                                currency: item.currency,
                              }).format(item.amountMinor / 100)}
                            </>
                          ) : item.kind === "files" ? (
                            <>
                              {item.category}
                              <br />
                              {item.hasStoredFile
                                ? item.downloadable ? "Available to download" : "Download unavailable"
                                : item.generatedExample ? "Synthetic demo download" : "Metadata only"}
                            </>
                          ) : (
                            "Prescription details"
                          )}
                        </td>
                        <td className="py-5 pl-3">
                          <button
                            type="button"
                            aria-label={`View ${item.kind === "treatments" ? item.title : item.label}`}
                            onClick={() => onView(item)}
                            className="text-label-m text-brand-foreground hover:underline"
                          >
                            View
                          </button>
                          {item.kind === "files" && item.downloadable && <a href={`/api/dental-record/files/${item.id}/download`} download className="mt-2 block text-body-s text-brand-foreground hover:underline">Download file</a>}
                          <Link href={`/dental-record/${item.visitId}`} className="mt-2 block text-body-s text-brand-foreground hover:underline">Visit summary</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <nav
              aria-label="Record history pages"
              className="mt-5 flex flex-wrap items-center justify-between gap-3"
            >
              <Button
                variant="secondary"
                disabled={data.page <= 1}
                onClick={() => onChange({ ...selection, page: data.page - 1 })}
              >
                Previous
              </Button>
              <p className="text-caption text-secondary">
                Page {data.page} of {data.pages} · {data.total} entries
              </p>
              <Button
                variant="secondary"
                disabled={data.page >= data.pages}
                onClick={() => onChange({ ...selection, page: data.page + 1 })}
              >
                Next
              </Button>
            </nav>
          </>
        )}
      </div>
    </section>
  );
};

export { RecordHistory };
