import Image from "next/image";
import { Badge } from "@/shared/ui";
import {
  teeth,
  upperTeeth,
  lowerTeeth,
  toothStatuses,
  type Tooth,
} from "../data/dental-record-data";

type ToothChartProps = {
  selectedTooth: number;
  onSelect: (number: number) => void;
};

const ToothRow = ({
  numbers,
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
          const tooth = teeth.find((item) => item.number === number) as Tooth;
          const selected = selectedTooth === number;
          return (
            <button
              key={number}
              type="button"
              aria-label={`Tooth ${number}, ${toothStatuses[tooth.status].label}`}
              aria-pressed={selected}
              onClick={() => onSelect(number)}
              className={`flex shrink-0 flex-col items-center justify-center gap-1 rounded-control border outline-line-brand ${selected ? "h-17.25 w-10.25 border-warning bg-[#fff5df]" : "h-16.5 w-9.5 border-transparent hover:bg-brand-subtle"}`}
            >
              <Image
                src={`/dental-record/tooth-${tooth.status}.svg`}
                width={36}
                height={36}
                alt=""
                aria-hidden="true"
                className="shrink-0"
              />
              <span
                className={`text-caption ${tooth.status === "missing" ? "text-disabled" : "text-secondary"}`}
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

const ToothChart = ({ selectedTooth, onSelect }: ToothChartProps) => (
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
          Tap a tooth to see its history
        </p>
      </div>
      <Badge>As of 4 May 2026</Badge>
    </div>
    <div className="relative overflow-x-auto pb-1 print:overflow-visible">
      <div className="min-w-168.5">
        <div className="mb-2 flex items-center justify-between text-caption text-tertiary">
          <span>Your right</span>
          <h3 className="text-overline">UPPER TEETH</h3>
          <span>Your left</span>
        </div>
        <ToothRow
          numbers={upperTeeth}
          selectedTooth={selectedTooth}
          onSelect={onSelect}
        />
        <hr className="my-5 border-line-subtle" />
        <div className="mb-2 flex items-center justify-between text-caption text-tertiary">
          <span>Your right</span>
          <h3 className="text-overline">LOWER TEETH</h3>
          <span>Your left</span>
        </div>
        <ToothRow
          numbers={lowerTeeth}
          selectedTooth={selectedTooth}
          onSelect={onSelect}
        />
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
          <span className="text-tertiary">{status.count}</span>
        </li>
      ))}
    </ul>
  </section>
);

export { ToothChart };
