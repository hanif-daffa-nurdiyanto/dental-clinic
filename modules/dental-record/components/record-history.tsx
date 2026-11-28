import Link from "next/link";
import {
  recordTabs,
  treatments,
  type RecordTab,
  type Treatment,
} from "../data/dental-record-data";
import { RecordIcon } from "./record-icon";

type RecordHistoryProps = {
  tab: RecordTab;
  onTabChange: (tab: RecordTab) => void;
  onView: (treatment: Treatment) => void;
};

const TreatmentTable = ({
  onView,
}: {
  onView: RecordHistoryProps["onView"];
}) => (
  <div className="relative overflow-x-auto">
    <table className="w-full min-w-[750px] text-left print:min-w-0">
      <caption className="sr-only">Available treatment history</caption>
      <thead className="border-b border-line text-caption text-tertiary">
        <tr>
          {["Date", "What was done", "Tooth", "Dentist", "Cost", ""].map(
            (label) => (
              <th
                key={label}
                scope="col"
                className="px-3 py-3 font-medium first:pl-0 last:pr-0"
              >
                {label || <span className="sr-only">Details</span>}
              </th>
            ),
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-line-subtle">
        {treatments.map((item) => (
          <tr key={item.id}>
            <td className="py-5 pr-3 whitespace-nowrap">{item.date}</td>
            <td className="px-3 py-5">
              <p className="font-medium">{item.title}</p>
              <p className="mt-0.5 text-body-s text-secondary">
                {item.description}
              </p>
            </td>
            <td className="px-3 py-5">
              <span className="rounded-control-sm border border-line px-2 py-1 text-caption">
                {item.tooth}
              </span>
            </td>
            <td className="px-3 py-5 whitespace-nowrap">{item.dentist}</td>
            <td className="px-3 py-5 whitespace-nowrap">{item.cost}</td>
            <td className="py-5 pl-3">
              {item.summaryHref ? (
                <Link
                  href={item.summaryHref}
                  aria-label={`View ${item.title}, ${item.date}`}
                  className="inline-flex items-center gap-1 text-label-m text-brand-foreground print:hidden"
                >
                  View
                  <RecordIcon name="chevron" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onView(item)}
                  aria-label={`View ${item.title}, ${item.date}`}
                  className="inline-flex items-center gap-1 text-label-m text-brand-foreground print:hidden"
                >
                  View
                  <RecordIcon name="chevron" />
                </button>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="mt-3 text-caption text-tertiary">
      2 entries available in this preview.
    </p>
  </div>
);

const RecordHistory = ({ tab, onTabChange, onView }: RecordHistoryProps) => (
  <section
    aria-label="Dental record history"
    className="min-w-0 rounded-card border border-line bg-surface p-5 sm:p-7"
  >
    <div className="mb-4 flex flex-wrap items-center justify-between gap-4 print:hidden">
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
            aria-selected={tab === item.id}
            aria-controls="record-panel"
            tabIndex={tab === item.id ? 0 : -1}
            onClick={() => onTabChange(item.id)}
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
              onTabChange(recordTabs[next].id);
              document.getElementById(`tab-${recordTabs[next].id}`)?.focus();
            }}
            className={`flex h-9 shrink-0 items-center gap-2 rounded-control px-3 text-label-m ${tab === item.id ? "bg-brand-subtle text-brand-foreground" : "text-secondary hover:bg-subtle"}`}
          >
            {item.label}
            <span className="text-caption text-tertiary">{item.count}</span>
          </button>
        ))}
      </div>
      <p className="text-body-s text-tertiary">5 visits since June 2025</p>
    </div>
    <h2 className="mb-3 hidden text-heading-3 print:block">
      Available treatments
    </h2>
    <div
      id="record-panel"
      role="tabpanel"
      aria-labelledby={`tab-${tab}`}
      tabIndex={0}
      className="outline-line-brand print:hidden"
    >
      {tab === "treatments" && <TreatmentTable onView={onView} />}
      {tab !== "treatments" && (
        <div className="rounded-tile bg-app px-5 py-10 text-center">
          <h3 className="text-heading-3">
            {tab === "files" ? "X-rays & files" : "Prescriptions"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-secondary">
            {tab === "files"
              ? "File previews and downloads are not included in this design preview."
              : "Prescription details are not included in this design preview."}
          </p>
        </div>
      )}
    </div>
    <div className="hidden print:block">
      <TreatmentTable onView={onView} />
    </div>
  </section>
);

export { RecordHistory };
