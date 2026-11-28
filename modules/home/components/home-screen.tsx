import { PortalShell } from "@/modules/portal";
import { HomeHero } from "./home-hero";
import { QuickActions } from "./quick-actions";
import { SmileSummary } from "./smile-summary";
import { TreatmentPlan } from "./treatment-plan";
import { HomeAside } from "./home-aside";

const HomeScreen = () => (
  <PortalShell>
    <main id="main-content" className="space-y-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 xl:px-10">
      <HomeHero />
      <QuickActions />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6"><SmileSummary /><TreatmentPlan /></div>
        <HomeAside />
      </div>
    </main>
  </PortalShell>
);

export { HomeScreen };
