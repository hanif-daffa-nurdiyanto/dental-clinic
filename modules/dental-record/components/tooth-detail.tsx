import Image from "next/image";
import {
  toothStatuses,
  tooth36History,
  type Tooth,
} from "../data/dental-record-data";
import { RecordIcon } from "./record-icon";

const descriptions = {
  healthy: "Marked healthy in the tooth chart.",
  filling: "A filling is recorded for this tooth.",
  watch: "Marked to keep an eye on in the tooth chart.",
  cavity: "A cavity is recorded in the tooth chart.",
  crown: "A crown is recorded for this tooth.",
  missing: "Marked as missing or removed in the tooth chart.",
} as const;

const ToothDetail = ({ tooth }: { tooth: Tooth }) => (
  <aside
    aria-labelledby="selected-tooth-title"
    aria-live="polite"
    className="min-w-0 space-y-4 rounded-card border border-line bg-surface p-6"
  >
    <div className="flex items-center gap-3.5">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-tile bg-[#fff5df]">
        <Image
          src={
            tooth.status === "watch"
              ? "/dental-record/tooth-watch-detail.svg"
              : `/dental-record/tooth-${tooth.status}.svg`
          }
          width={tooth.status === "watch" ? 28 : 36}
          height={tooth.status === "watch" ? 28 : 36}
          alt=""
          aria-hidden="true"
        />
      </span>
      <div>
        <h2
          id="selected-tooth-title"
          className="text-[22px] leading-7.5 font-semibold tracking-[-0.01em]"
        >
          Tooth {tooth.number}
        </h2>
        <p className="mt-0.5 text-body-s text-secondary">
          {tooth.number === 36 ? "Lower left first molar" : tooth.quadrant}
        </p>
      </div>
    </div>
    <div className="inline-flex h-6 items-center gap-1.5 rounded-full border border-line px-2 text-label-s">
      <span
        className={`size-1.5 rounded-full ${toothStatuses[tooth.status].dot}`}
      />
      {toothStatuses[tooth.status].label}
    </div>
    <p>
      {tooth.number === 36
        ? "Early enamel wear on the chewing surface. No treatment needed yet; your dentist will re-check it at your next cleaning."
        : descriptions[tooth.status]}
    </p>
    <section className="space-y-2">
      <h3 className="text-overline text-tertiary">HISTORY</h3>
      {tooth.number === 36 ? (
        <dl className="divide-y divide-line-subtle">
          {tooth36History.map((item) => (
            <div
              key={item.date}
              className="flex items-start gap-4 py-2.5 first:pt-0"
            >
              <dt className="w-18 shrink-0 text-caption text-tertiary">
                {item.date}
              </dt>
              <dd className="text-body-s">{item.description}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-body-s text-tertiary">
          No additional history is available in this preview.
        </p>
      )}
    </section>
    {tooth.number === 36 && (
      <div className="flex items-start gap-3 rounded-tile bg-accent-subtle px-3.5 py-3">
        <RecordIcon name="tip" />
        <p className="text-body-s text-secondary">
          Tip: a soft brush and fluoride toothpaste help protect worn enamel.
        </p>
      </div>
    )}
  </aside>
);

export { ToothDetail };
