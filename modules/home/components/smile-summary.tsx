import Image from "next/image";
import { PortalAction } from "@/modules/portal";
import { Avatar } from "@/shared/ui/avatar";
import { PortalIcon } from "@/shared/ui/portal-icon";
import { smileStats } from "../data/home-data";

const SmileSummary = () => (
  <section aria-labelledby="smile-summary-title" className="space-y-5 rounded-card border border-line bg-surface p-5 sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-0.5"><h2 id="smile-summary-title" className="text-heading-2">Your smile at a glance</h2><p className="text-body-s text-secondary">From your last check-up on 13 April 2026</p></div>
      <PortalAction action="record" className="inline-flex items-center gap-1 text-label-m text-brand-foreground hover:underline">Open dental record<PortalIcon name="chevron-brand" /></PortalAction>
    </div>
    <div className="grid grid-cols-2 gap-3 min-[1400px]:grid-cols-4">
      {smileStats.map((stat) => (
        <div key={stat.label} className="space-y-1.5 rounded-tile bg-subtle p-4">
          <p className="flex items-end gap-1.5"><span className="text-number-l">{stat.value}</span>{stat.unit && <span className="text-body-s text-tertiary">{stat.unit}</span>}</p>
          <p className="flex items-center gap-1.5 whitespace-nowrap text-body-s text-secondary"><Image src={`/design-system/badge-${stat.tone}.svg`} width={6} height={6} alt="" aria-hidden="true" className="shrink-0" />{stat.label}</p>
        </div>
      ))}
    </div>
    <div className="flex items-center gap-3 rounded-tile bg-accent-subtle px-4 py-3.5"><Avatar initials="MS" /><div className="min-w-0 space-y-0.5"><h3 className="text-label-s text-brand-foreground">Note from Dr. Santos</h3><p>“Gums look healthy. Keep flossing around the lower molars and we’ll re-check tooth 36 at your cleaning.”</p></div></div>
  </section>
);

export { SmileSummary };
