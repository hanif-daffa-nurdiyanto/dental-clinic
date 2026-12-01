"use client";
import { PortalShell } from "@/modules/portal";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { useHome } from "../hooks/use-home";
import { homeDate } from "../data/home-data";
import { HomeHero } from "./home-hero";
import { QuickActions } from "./quick-actions";
import { SmileSummary } from "./smile-summary";
import { TreatmentPlan } from "./treatment-plan";
import { HomeAside } from "./home-aside";
const HomeScreen = () => {
  const query = useHome(); const data = query.data;
  return <PortalShell active="home" title="Home" subtitle={data ? homeDate(data.asOf, data.timezone, { dateStyle: "full" }) : ""}>
    {!data && !query.isError && <PortalContentSkeleton />}
    {query.isError && <p role="alert" className="px-6 py-4 text-secondary">Could not refresh your Home data. <button type="button" onClick={() => void query.refetch()} className="text-brand-foreground underline">Try again</button></p>}
    {data && <main id="main-content" className="space-y-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 xl:px-10">
      {data.isSynthetic && <p className="text-caption text-tertiary">Synthetic demo data · not a real clinical record.</p>}
      <HomeHero data={data} /><QuickActions data={data} />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]"><div className="min-w-0 space-y-6"><SmileSummary data={data} /><TreatmentPlan data={data} /></div><HomeAside data={data} /></div>
    </main>}
  </PortalShell>;
};
export { HomeScreen };
