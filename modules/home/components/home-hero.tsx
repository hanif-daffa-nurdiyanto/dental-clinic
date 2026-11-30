"use client";

import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";
import Image from "next/image";
import { Badge } from "@/shared/ui";
import { Avatar } from "@/shared/ui/avatar";
import { PortalIcon } from "@/shared/ui/portal-icon";
import { PortalButton } from "@/modules/portal";

const HomeHero = () => {
  const identity = usePortalIdentity();
  return (
  <section aria-labelledby="home-greeting" className="relative isolate flex flex-col gap-8 overflow-hidden rounded-hero bg-inverse p-6 sm:p-7 sm:pl-10 xl:flex-row xl:items-center xl:gap-10">
    <Image src="/portal/hero-arc-outer.svg" width={520} height={520} alt="" aria-hidden="true" className="pointer-events-none absolute top-[-300px] left-[-180px] -z-10 max-w-none" />
    <Image src="/portal/hero-arc-inner.svg" width={360} height={360} alt="" aria-hidden="true" className="pointer-events-none absolute top-[-220px] left-[-100px] -z-10 max-w-none" />
    <Image src="/portal/hero-arc-bottom.svg" width={700} height={700} alt="" aria-hidden="true" className="pointer-events-none absolute top-30 left-75 -z-10 max-w-none" />
    <div className="flex min-w-0 flex-1 flex-col items-start gap-4">
      <p className="inline-flex items-center gap-2 rounded-full border border-line-brand py-1.5 pr-3 pl-2.5 text-label-s text-on-inverse"><PortalIcon name="hero-status" />You’re all set for your next visit</p>
      <h1 id="home-greeting" className="text-[40px] leading-[46px] tracking-[-0.015em] text-on-inverse sm:text-hero">Good morning,<br /><span className="font-bold">{identity?.patient?.firstName ?? "Patient"}.</span></h1>
      <p className="max-w-100 text-body-l text-inverse-secondary">Your cleaning is in 12 days. Nothing else needs your attention today.</p>
    </div>
    <div className="relative flex w-full shrink-0 flex-col gap-4.5 rounded-card bg-surface px-5 py-5.5 sm:px-6 xl:w-110">
      <div className="flex items-center justify-between gap-3"><h2 className="text-overline text-tertiary">NEXT VISIT</h2><Badge tone="brand">Confirmed</Badge></div>
      <div className="flex items-center gap-4">
        <div className="flex h-19 w-17 shrink-0 flex-col items-center justify-center rounded-tile bg-brand-subtle"><span className="text-overline text-brand-foreground">OCT</span><span className="text-number-l">14</span></div>
        <div className="min-w-0 space-y-1"><h3 className="text-heading-3">Cleaning &amp; polish</h3><p className="text-secondary">Wednesday · 10:30 – 11:15 AM</p><div className="flex items-center gap-2 pt-0.5"><Avatar initials="MS" size="sm" /><span className="text-body-s text-secondary">Dr. Maria Santos</span></div></div>
      </div>
      <div className="flex gap-2"><PortalButton action="appointment" className="min-w-0 flex-1">View details</PortalButton><PortalButton action="reschedule" variant="secondary" className="min-w-0 flex-1">Reschedule</PortalButton></div>
    </div>
  </section>
);
};

export { HomeHero };
