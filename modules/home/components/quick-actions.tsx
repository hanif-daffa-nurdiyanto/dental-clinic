import Link from "next/link";
import { PortalIcon, type PortalIconName } from "@/shared/ui/portal-icon";
import type { HomeData } from "../contracts";
import { healthDescription } from "../data/home-data";
const QuickActions = ({ data }: { data: HomeData }) => {
  const actions: { title: string; description: string; icon: PortalIconName; href: string }[] = [
    { title: "Book an appointment", description: "Pick a service, day and time", icon: "book-appointment", href: "/book-appointment" },
    { title: "See my dental record", description: "Chart, treatments and files", icon: "dental-record", href: "/dental-record" },
    { title: "Update health details", description: healthDescription(data), icon: "health-profile", href: "/health-profile" },
  ];
  return <nav aria-label="Quick actions" className="grid gap-4 xl:grid-cols-3">{actions.map((item) => <Link key={item.href} href={item.href} className="flex min-w-0 items-center gap-3.5 rounded-[18px] border border-line bg-surface px-4.5 py-4 text-left transition-colors hover:bg-subtle focus-visible:outline-line-brand"><span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-brand-subtle"><PortalIcon name={item.icon} /></span><span className="min-w-0 flex-1"><span className="block text-title">{item.title}</span><span className="mt-0.5 block text-body-s text-secondary">{item.description}</span></span><PortalIcon name="arrow-right" /></Link>)}</nav>;
};
export { QuickActions };
