"use client";

import { createContext, Suspense, useContext, useEffect, useRef, useState, type ReactNode, type Dispatch, type SetStateAction } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useQueryScope } from "@/shared/query/query-provider";
import { meQueryOptions } from "@/modules/auth/queries/me-query";
import { PortalIdentityProvider } from "@/modules/auth/components/portal-identity-context";
import { Avatar } from "@/shared/ui/avatar";
import { PortalIcon } from "@/shared/ui/portal-icon";
import { PortalActionsProvider, PortalAction, PortalButton } from "./portal-actions";
import { PortalSidebar } from "./portal-sidebar";
import { NotificationsMenu } from "./notifications-menu";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";

type PortalShellProps = {
  children: ReactNode;
  active?: "home" | "booking" | "appointments" | "record" | "profile" | "settings";
  title?: string;
  subtitle?: string;
  showBookingAction?: boolean;
};

const PortalChrome = ({ children, active = "home", title = "Home", subtitle = "Friday, 2 October 2026", showBookingAction = active !== "booking" }: PortalShellProps) => {
  const menu = useRef<HTMLDialogElement>(null);
  const identity = usePortalIdentity();
  const name = identity?.patient ? `${identity.patient.firstName} ${identity.patient.lastName}` : identity?.user.name ?? "Patient";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <PortalActionsProvider>
      <a href="#main-content" className="sr-only fixed top-2 left-2 z-50 rounded-control bg-surface p-3 focus:not-sr-only">Skip to content</a>
      <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block print:hidden"><PortalSidebar active={active} /></div>
      <dialog ref={menu} aria-label="Navigation menu" className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none border-0 bg-surface p-0 backdrop:bg-inverse/40">
        <div className="absolute top-2 right-2"><button type="button" aria-label="Close navigation" onClick={() => menu.current?.close()} className="rounded-control-sm px-2 text-2xl text-secondary">×</button></div>
        <PortalSidebar active={active} onNavigate={() => menu.current?.close()} />
      </dialog>
      <div className="min-w-0 lg:pl-66 print:pl-0">
        <header className="print:hidden sticky top-0 z-10 flex h-18 items-center gap-3 border-b border-line bg-surface px-4 sm:gap-4 sm:px-6 xl:px-10">
          <button type="button" onClick={() => menu.current?.showModal()} aria-label="Open navigation" className="flex size-9 shrink-0 flex-col items-center justify-center gap-1 rounded-control border border-line lg:hidden"><span className="h-px w-4 bg-foreground" /><span className="h-px w-4 bg-foreground" /><span className="h-px w-4 bg-foreground" /></button>
          <div className="min-w-0 flex-1"><p className="truncate text-heading-3">{title}</p>{subtitle && <p className="truncate text-body-s text-secondary">{subtitle}</p>}</div>
          {showBookingAction && <div className="hidden sm:block"><PortalButton action="booking"><PortalIcon name="plus" />Book appointment</PortalButton></div>}
          <NotificationsMenu />
          <div className="hidden h-7 w-px bg-line sm:block" />
          <PortalAction action="profile" className="flex shrink-0 items-center gap-2.5 text-left" aria-label={`${name}, patient profile`}><Avatar initials={initials} src={identity?.user.image ?? undefined} /><span className="hidden min-w-0 max-w-52 sm:block"><span className="block truncate font-medium">{name}</span><span title={identity?.user.email} className="block truncate text-caption text-tertiary">{identity?.user.email ?? "Patient"}</span></span><span className="hidden sm:block"><PortalIcon name="chevron-down" /></span></PortalAction>
        </header>
        {children}
      </div>
    </PortalActionsProvider>
  );
};

type PortalMetadata = Omit<PortalShellProps, "children"> & { path: string };
type PortalMetadataContextValue = { pathname: string; setMetadata: Dispatch<SetStateAction<PortalMetadata | null>> };
const PortalMetadataContext = createContext<PortalMetadataContextValue | null>(null);
// Only this observer reads runtime URL data. The persistent chrome stays outside Suspense.
const PortalRouteObserver = ({ onChange }: { onChange: (pathname: string) => void }) => {
  const pathname = usePathname();
  useEffect(() => { onChange(pathname); }, [pathname, onChange]);
  return null;
};
const routeMetadata = (path: string): Omit<PortalShellProps, "children"> => {
  if (path.startsWith("/book-appointment")) return { active: "booking", title: "Book an appointment", subtitle: "" };
  if (path.startsWith("/my-appointments")) return { active: "appointments", title: path.endsWith("/reschedule") ? "Reschedule appointment" : "My appointments", subtitle: "" };
  if (path.startsWith("/dental-record")) return { active: "record", title: "Dental record", subtitle: "" };
  if (path.startsWith("/health-profile")) return { active: "profile", title: "Health profile", subtitle: "" };
  if (path.startsWith("/settings")) return { active: "settings", title: "Settings", subtitle: "" };
  return { active: "home", title: "Home", subtitle: "" };
};
const PortalFrame = ({ children }: { children: ReactNode }) => {
  const [pathname, setPathname] = useState("");
  const scope = useQueryScope();
  // Reuse the existing session bootstrap query; navigation does not own the shell.
  const identity = useQuery(meQueryOptions(scope, true));
  const [metadata, setMetadata] = useState<PortalMetadata | null>(null);
  const chrome = metadata?.path === pathname ? metadata : routeMetadata(pathname);
  return <PortalIdentityProvider identity={identity.data ?? null}><PortalMetadataContext value={{ pathname, setMetadata }}><PortalChrome {...chrome}><Suspense fallback={null}><PortalRouteObserver onChange={setPathname} /></Suspense>{children}</PortalChrome></PortalMetadataContext></PortalIdentityProvider>;
};
const PortalShell = ({ children, active, title, subtitle, showBookingAction }: PortalShellProps) => {
  const metadataContext = useContext(PortalMetadataContext);
  const setMetadata = metadataContext?.setMetadata;
  const pathname = metadataContext?.pathname ?? "";
  useEffect(() => { if (setMetadata) setMetadata({ path: pathname, active, title, subtitle, showBookingAction }); }, [setMetadata, pathname, active, title, subtitle, showBookingAction]);
  if (!setMetadata) return <PortalChrome active={active} title={title} subtitle={subtitle} showBookingAction={showBookingAction}>{children}</PortalChrome>;
  return children;
};

export { PortalShell, PortalFrame };
