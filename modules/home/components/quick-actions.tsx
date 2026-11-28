import { PortalAction } from "@/modules/portal";
import { PortalIcon } from "@/shared/ui/portal-icon";
import { quickActions } from "../data/home-data";

const QuickActions = () => (
  <nav aria-label="Quick actions" className="grid gap-4 xl:grid-cols-3">
    {quickActions.map((item) => (
      <PortalAction key={item.action} action={item.action} className="flex min-w-0 items-center gap-3.5 rounded-[18px] border border-line bg-surface px-4.5 py-4 text-left transition-colors hover:bg-subtle focus-visible:outline-line-brand">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[13.2px] bg-brand-subtle"><PortalIcon name={item.icon} /></span>
        <span className="min-w-0 flex-1"><span className="block text-title">{item.title}</span><span className="mt-0.5 block text-body-s text-secondary">{item.description}</span></span>
        <PortalIcon name="arrow-right" />
      </PortalAction>
    ))}
  </nav>
);

export { QuickActions };
