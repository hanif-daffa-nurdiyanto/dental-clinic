import { PortalShell } from "@/modules/portal";

const AppointmentLoadingScreen = () => (
  <PortalShell active="appointments" title="My appointments" subtitle="">
    <main id="main-content" aria-busy="true" className="space-y-6 px-4 pt-7 pb-12 sm:px-6 xl:px-10">
      <p role="status" className="text-secondary">Loading appointment…</p>
      <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
        <div className="space-y-4 rounded-card border border-line bg-surface p-7"><div className="h-8 w-2/3 rounded-control bg-muted" /><div className="h-5 w-1/2 rounded-control bg-muted" /></div>
        <div className="grid gap-6 min-[90rem]:grid-cols-[minmax(0,1fr)_360px]"><div className="h-80 rounded-card border border-line bg-surface" /><div className="h-56 rounded-card border border-line bg-surface" /></div>
      </div>
    </main>
  </PortalShell>
);

export { AppointmentLoadingScreen };
