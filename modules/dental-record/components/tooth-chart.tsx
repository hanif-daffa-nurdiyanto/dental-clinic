import Image from "next/image";
import { Badge } from "@/shared/ui";
import type { RecordOverview } from "../contracts";
import {
  upperTeeth,
  lowerTeeth,
  toothStatuses,
} from "../data/dental-record-data";

type ToothChartProps = {
  data: RecordOverview;
  selectedTooth: number;
  onSelect: (number: number) => void;
};
const ToothRow = ({
  numbers,
  data,
  selectedTooth,
  onSelect,
}: ToothChartProps & { numbers: number[] }) => (
  <div className="relative mx-auto flex w-max items-center justify-center gap-4.25">
    <span
      aria-hidden="true"
      className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-line"
    />
    {[numbers.slice(0, 8), numbers.slice(8)].map((half, index) => (
      <div key={index} className="flex items-center gap-0.5">
        {half.map((number) => {
          const status = data.teeth.find(
            (item) => item.number === number,
          )?.status;
          const appearance = toothStatuses[status ?? "unrecorded"];
          const selected = selectedTooth === number;
          return (
            <button
              key={number}
              type="button"
              aria-label={`Tooth ${number}, ${appearance.label}`}
              aria-pressed={selected}
              onClick={() => onSelect(number)}
              className={`flex shrink-0 flex-col items-center justify-center gap-1 rounded-control border outline-line-brand ${selected ? "h-17.25 w-10.25 border-line-brand bg-brand-subtle" : "h-16.5 w-9.5 border-transparent hover:bg-brand-subtle"}`}
            >
              <Image
                src={`/dental-record/tooth-${status?.toLowerCase() ?? "healthy"}.svg`}
                width={36}
                height={36}
                alt=""
                aria-hidden="true"
                className={status ? "shrink-0" : "shrink-0 opacity-30"}
              />
              <span
                className={`text-caption ${status === "MISSING" ? "text-disabled" : "text-secondary"}`}
              >
                {number}
              </span>
            </button>
          );
        })}
      </div>
    ))}
  </div>
);
const ToothChart = (props: ToothChartProps) => (
  <section
    aria-labelledby="tooth-chart-title"
    className="min-w-0 rounded-card border border-line bg-surface p-5 sm:p-7 print:break-inside-avoid print:p-3"
  >
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-0.5">
        <h2 id="tooth-chart-title" className="text-heading-3">
          Tooth chart
        </h2>
        <p className="text-body-s text-secondary">
          Tap a tooth to see its recorded history
        </p>
      </div>
      <Badge>
        {props.data.teeth.length} of {upperTeeth.length + lowerTeeth.length}{" "}
        recorded
      </Badge>
    </div>
    <div className="relative overflow-x-auto pb-1 print:overflow-visible">
      <div className="min-w-168.5">
        {[
          { label: "UPPER TEETH", numbers: upperTeeth },
          { label: "LOWER TEETH", numbers: lowerTeeth },
        ].map((row, index) => (
          <div key={row.label}>
            {index > 0 && <hr className="my-5 border-line-subtle" />}
            <div className="mb-2 flex items-center justify-between text-caption text-tertiary">
              <span>Your right</span>
              <h3 className="text-overline">{row.label}</h3>
              <span>Your left</span>
            </div>
            <ToothRow {...props} numbers={row.numbers} />
          </div>
        ))}
      </div>
    </div>
    <p className="mt-2 text-caption text-tertiary sm:hidden print:hidden">
      Swipe the chart to view all teeth.
    </p>
    <ul aria-label="Tooth status legend" className="mt-4 flex flex-wrap gap-2">
      {Object.entries(toothStatuses).map(([key, status]) => (
        <li
          key={key}
          className="flex h-7.5 items-center gap-2 rounded-full border border-line px-2.5 text-caption"
        >
          <span className={`size-2.5 rounded-full ${status.dot}`} />
          <span>{status.label}</span>
          <span className="text-tertiary">
            {props.data.counts[key as keyof RecordOverview["counts"]]}
          </span>
        </li>
      ))}
    </ul>
  </section>
);

export { ToothChart };
