import Link from "next/link";
import { LogoutButton } from "@/modules/auth/client";
import { PortalIcon } from "@/shared/ui/portal-icon";
const PortalSidebar = ({ onNavigate, active = "home" }: { onNavigate?: () => void; active?: "home" | "booking" | "appointments" | "record" | "profile" | "settings" }) => (
  <aside className="flex h-full w-66 shrink-0 flex-col gap-6 border-r border-line bg-surface px-4 pt-6 pb-4">
    <Link href="/" className="flex items-center gap-[9px] pl-2" aria-label="ToothTrackr home" onClick={onNavigate}>
      <PortalIcon name="logo-mark" />
      <span className="text-logo">ToothTrackr</span>
    </Link>
    <nav aria-label="Main navigation" className="space-y-1">
      <p className="pb-1.5 pl-3 text-overline text-tertiary">MENU</p>
      <Link href="/" aria-current={active === "home" ? "page" : undefined} onClick={onNavigate} className={`flex h-10 items-center gap-3 rounded-control px-3 ${active === "home" ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><PortalIcon name="nav-home" />Home</Link>
      <Link href="/book-appointment" aria-current={active === "booking" ? "page" : undefined} onClick={onNavigate} className={`flex h-10 items-center gap-3 rounded-control px-3 ${active === "booking" ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><PortalIcon name={active === "booking" ? "nav-book-active" : "nav-book"} />Book appointment</Link>
      <Link href="/my-appointments" aria-current={active === "appointments" ? "page" : undefined} onClick={onNavigate} className={`flex h-10 items-center gap-3 rounded-control px-3 ${active === "appointments" ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><PortalIcon name={active === "appointments" ? "nav-appointments-active" : "nav-appointments"} /><span className="flex-1">My appointments</span><span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-label-s text-on-brand">1</span></Link>
      <Link href="/dental-record" aria-current={active === "record" ? "page" : undefined} onClick={onNavigate} className={`flex h-10 items-center gap-3 rounded-control px-3 ${active === "record" ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><PortalIcon name={active === "record" ? "nav-record-active" : "nav-record"} />Dental record</Link>
      <Link href="/health-profile" aria-current={active === "profile" ? "page" : undefined} onClick={onNavigate} className={`flex h-10 items-center gap-3 rounded-control px-3 ${active === "profile" ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><PortalIcon name={active === "profile" ? "nav-health-active" : "nav-health"} />Health profile</Link>
    </nav>
    <div className="flex-1" />
    <div className="space-y-2.5 rounded-tile bg-brand-subtle p-4">
      <p className="font-medium">Need to reach us?</p>
      <p className="text-body-s text-secondary">Mon–Sat, 9 AM – 6 PM<br />(02) 8123 4567</p>
      <a href="tel:+63281234567" className="inline-flex h-8 items-center gap-2 rounded-control-sm border border-line-strong bg-surface px-3 text-button-s"><PortalIcon name="phone" />Call the clinic</a>
    </div>
    <div className="space-y-1">
      <Link href="/settings" aria-current={active === "settings" ? "page" : undefined} onClick={onNavigate} className={`flex h-10 w-full items-center gap-3 rounded-control px-3 ${active === "settings" ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><PortalIcon name="settings" />Settings</Link>
      <LogoutButton onLoggedOut={onNavigate} className="flex h-10 w-full items-center gap-3 rounded-control px-3 text-secondary hover:bg-subtle"><PortalIcon name="logout" />Log out</LogoutButton>
    </div>
  </aside>
);

export { PortalSidebar };
