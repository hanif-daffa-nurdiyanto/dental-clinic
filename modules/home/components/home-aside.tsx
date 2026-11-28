import { PortalAction } from "@/modules/portal";
import { PortalIcon } from "@/shared/ui/portal-icon";
import { recentVisits, reminders } from "../data/home-data";

const BeforeVisit = () => (
  <section aria-labelledby="before-visit-title" className="rounded-card border border-line bg-surface p-6">
    <div className="mb-3 flex items-center justify-between gap-2"><h2 id="before-visit-title" className="text-heading-3">Before your visit</h2><p className="text-body-s text-secondary">2 of 3</p></div>
    <ul className="space-y-1">{reminders.map((item) => <li key={item.title} className="flex items-start gap-3 py-2.5"><span aria-label={item.done ? "Completed" : "To bring"} className={`flex size-5.5 shrink-0 items-center justify-center rounded-full ${item.done ? "bg-accent" : "border-[1.5px] border-line-strong"}`}>{item.done && <PortalIcon name="check-small" />}</span><div><p className={`font-medium ${item.done ? "text-secondary" : "text-foreground"}`}>{item.title}</p><p className="text-caption text-tertiary">{item.description}</p></div></li>)}</ul>
  </section>
);

const GettingThere = () => (
  <section aria-labelledby="getting-there-title" className="space-y-3.5 rounded-card border border-line bg-surface p-6">
    <h2 id="getting-there-title" className="text-heading-3">Getting there</h2>
    <div aria-hidden="true" className="relative h-30 overflow-hidden rounded-[14px] bg-brand-subtle">
      <div className="absolute top-10 left-[-21.39px] flex h-[65.572px] w-[397.499px] items-center justify-center"><div className="h-2.5 w-100 shrink-0 rotate-8 bg-surface" /></div>
      <div className="absolute top-[56.1px] -left-5 flex h-[33.888px] w-[399.444px] items-center justify-center"><div className="h-1.5 w-100 shrink-0 -rotate-4 bg-surface" /></div>
      <div className="absolute top-[-21.74px] left-27.5 flex h-[179.002px] w-[41.105px] items-center justify-center"><div className="h-45 w-2.5 shrink-0 -rotate-10 bg-surface" /></div>
      <div className="absolute -top-5 left-[201.18px] flex h-[179.641px] w-[24.782px] items-center justify-center"><div className="h-45 w-1.5 shrink-0 rotate-6 bg-surface" /></div>
      <span className="absolute top-10 left-37.5 flex size-9 items-center justify-center rounded-full bg-brand"><PortalIcon name="map-marker" /></span>
    </div>
    <p className="flex items-start gap-2.5 text-body-s text-secondary"><PortalIcon name="map-pin" /><span>2F Arcadia Building, Katipunan Ave, Quezon City</span></p>
    <p className="flex items-start gap-2.5 text-body-s text-secondary"><PortalIcon name="clock" /><span>Open today until 6:00 PM</span></p>
    <a href="https://www.google.com/maps/search/?api=1&query=Arcadia+Building+Katipunan+Ave+Quezon+City" target="_blank" rel="noreferrer" className="flex h-10 items-center justify-center gap-2 rounded-control border border-line-strong text-button-m hover:bg-subtle"><PortalIcon name="directions" />Get directions</a>
  </section>
);

const RecentVisits = () => (
  <section aria-labelledby="recent-visits-title" className="rounded-card border border-line bg-surface p-6">
    <div className="mb-3 flex items-center justify-between"><h2 id="recent-visits-title" className="text-heading-3">Recent visits</h2><PortalAction action="appointments" className="text-label-m text-brand-foreground hover:underline">See all</PortalAction></div>
    <ul className="space-y-1">{recentVisits.map((visit) => <li key={visit.title}><PortalAction action="record" className="flex w-full items-center gap-3 py-2.5 text-left"><span className="min-w-0 flex-1"><span className="block font-medium">{visit.title}</span><span className="block text-caption text-tertiary">{visit.date}</span></span><PortalIcon name="chevron-right" /></PortalAction></li>)}</ul>
  </section>
);

const HomeAside = () => <aside aria-label="Visit information" className="space-y-6"><BeforeVisit /><GettingThere /><RecentVisits /></aside>;

export { HomeAside };
