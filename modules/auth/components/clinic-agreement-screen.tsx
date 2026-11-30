"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button, Input, PortalIcon } from "@/shared/ui";
import { agreementSummary } from "../data/registration-data";
import { RegistrationHeading, RegistrationShell } from "./registration-shell";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { z } from "zod";
import { useState } from "react";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { fetchApi } from "@/shared/api/fetch-api";
import { agreementDataSchema } from "@/modules/onboarding/agreement-contracts";
import { useAgreementEditor } from "@/modules/onboarding/hooks/use-agreement-editor";

const ClinicAgreementScreen = () => {
  const scope = useQueryScope();
  const queryKey = scope ? [...queryKeys.session(scope), "agreement"] : ["anonymous", "agreement"];
  const query = useQuery({ queryKey, queryFn: ({ signal }) => fetchApi("/api/onboarding/agreement", { schema: agreementDataSchema, signal }), enabled: Boolean(scope), staleTime: 60_000, refetchOnWindowFocus: false });
  if (query.isError) return <RegistrationShell step={2}><p role="alert" className="p-6 text-danger-foreground">Could not load your agreement. Refresh to try again.</p></RegistrationShell>;
  if (!query.data) return <RegistrationShell step={2}><p role="status" className="p-6 text-secondary">Loading clinic agreement…</p></RegistrationShell>;
  return <AgreementEditor key={query.data.document.id} data={query.data} queryKey={queryKey} />;
};

const AgreementEditor = ({ data, queryKey }: { data: z.infer<typeof agreementDataSchema>; queryKey: QueryKey }) => {
  const router = useRouter();
  const client = useQueryClient();
  const scope = useQueryScope();
  const { form: agreement, setForm: setAgreement, persist, acceptance, busy, dirty, error } = useAgreementEditor(data, queryKey);
  const [navigating, setNavigating] = useState(false);
  const navigate = async (path: string, accept = false) => {
    if (navigating) return;
    setNavigating(true);
    try {
      await persist(agreement, accept ? "accept" : "draft");
      if (accept && scope) await client.invalidateQueries({ queryKey: queryKeys.session(scope) });
      router.push(path); router.refresh();
    } catch { /* Persistence error is shown in the editor. */ }
    finally { setNavigating(false); }
  };
  const signedDate = acceptance ? new Intl.DateTimeFormat("en-GB", { timeZone: data.clinic.timezone, day: "numeric", month: "long", year: "numeric" }).format(new Date(acceptance.acceptedAt)) : new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(`${data.today}T12:00:00Z`));
  const valid = agreement.agreement && agreement.examination && agreement.signature.trim().length >= 3;

  return <RegistrationShell step={2} footnote="Your draft is saved automatically. Signing records your consent to this version of the clinic agreement." saveAction={<><span role="status" className="text-tertiary">{error ? "Not saved" : busy || dirty ? "Saving…" : "Saved"}</span><button type="button" disabled={busy || navigating || Boolean(error)} onClick={() => { void navigate("/login"); }} className="inline-flex h-8 items-center rounded-control-sm border border-line-strong bg-surface px-3 text-button-s disabled:opacity-60">Save and exit</button></>}><div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_328px] print:block">
    <section className="min-w-0 rounded-[24px] border border-line bg-surface p-6 shadow-sm sm:p-10"><RegistrationHeading title="Clinic agreement" description="Please read how we work together. The short version is below; the full agreement follows." />
      <h2 className="mt-7 text-overline text-tertiary">IN SHORT</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{agreementSummary.map((item) => <div key={item.title} className="flex items-start gap-3 rounded-tile bg-brand-subtle p-4"><span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-surface"><Image src={item.icon === "shield" ? "/auth/shield.svg" : item.icon === "clock" ? "/portal/clock.svg" : `/appointment-detail/${item.icon}.svg`} width={18} height={18} alt="" aria-hidden="true" /></span><div><h3 className="text-label-m">{item.title}</h3><p className="mt-1 text-body-s text-secondary">{item.description}</p></div></div>)}</div>
      <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><h2 className="text-overline text-tertiary">FULL AGREEMENT</h2><button type="button" title="Choose Save as PDF in the print dialog" onClick={() => window.print()} className="flex items-center gap-2 text-label-m text-brand-foreground print:hidden"><Image src="/dental-record/download-dark.svg" width={16} height={16} alt="" />Download PDF</button></div>
      <div role="region" aria-label="Full clinic agreement" tabIndex={0} className="mt-3 max-h-75 space-y-5 overflow-y-auto rounded-tile border border-line bg-subtle p-6 outline-line-brand print:max-h-none print:overflow-visible">{data.document.sections.map((item) => <section key={item.title}><h3 className="text-title">{item.title}</h3><p className="mt-2 text-secondary">{item.body}</p></section>)}</div>
      {error && <p role="alert" className="mt-4 text-danger-foreground">{error}</p>}{acceptance && <p className="mt-4 rounded-control bg-brand-subtle p-3 text-brand-foreground">Signed by {acceptance.signedName} on {signedDate}. This signed record is preserved.</p>}<p className="mt-3 text-caption text-tertiary">Version {data.document.version}</p><form className="mt-7" onSubmit={(event) => { event.preventDefault(); if (valid) void navigate("/health-check", true); }}><div className="space-y-4">{([{ key: "agreement", label: "I have read and agree to the Clinic agreement.", required: true }, { key: "examination", label: "I consent to examination, X-rays and routine cleaning.", required: true }, { key: "reminders", label: "Send me appointment reminders by email and SMS.", required: false }] as const).map((item) => <label key={item.key} className="flex items-start gap-3"><input type="checkbox" disabled={Boolean(acceptance) || navigating} checked={agreement[item.key]} required={item.required} onChange={(event) => setAgreement((current) => ({ ...current, [item.key]: event.target.checked }))} className="mt-0.5 size-5 shrink-0 accent-brand" /><span className="flex-1 text-body-l">{item.label}</span><span className="hidden pt-1 text-caption text-secondary sm:block">{item.required ? "Required" : "Optional"}</span></label>)}</div>
        <div className="mt-7 rounded-tile border border-line p-5"><div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]"><Input label="Type your full name to sign" readOnly={Boolean(acceptance) || navigating} autoComplete="name" required minLength={3} maxLength={200} value={agreement.signature} onChange={(event) => setAgreement((current) => ({ ...current, signature: event.target.value }))} /><Input label="Date" disabled value={signedDate} /></div><p className="mt-3 flex flex-wrap items-center gap-3 text-caption text-tertiary">Signed as <span className="font-editorial text-[28px] text-brand-foreground italic">{agreement.signature}</span></p></div>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 print:hidden"><Link href="/create-account" onClick={(event) => { event.preventDefault(); void navigate("/create-account"); }} className="flex items-center gap-2 text-label-m text-brand-foreground"><Image src="/appointment-detail/back.svg" width={16} height={16} alt="" />Back</Link><Button type="submit" size="lg" disabled={!valid || busy || navigating || Boolean(error)}>Agree and continue <span aria-hidden="true">→</span></Button></div>
      </form>
    </section>
    <aside aria-label="Clinic information" className="min-w-0 space-y-4 lg:sticky lg:top-48 lg:max-h-[calc(100dvh-13.5rem)] lg:overflow-y-auto print:hidden"><section className="rounded-card border border-line bg-surface p-5"><p className="text-overline text-tertiary">YOUR CLINIC</p><h2 className="mt-3 text-title">{data.clinic.name}</h2><p className="mt-3 flex items-start gap-2 text-body-s text-secondary"><PortalIcon name="map-pin" />2F Arcadia Building, Katipunan Ave, Quezon City</p><p className="mt-3 flex items-center gap-2 text-body-s text-secondary"><PortalIcon name="clock" />Mon–Sat · 9:00 AM – 6:00 PM</p><a href="tel:+63281234567" className="mt-3 flex items-center gap-2 text-body-s text-secondary"><PortalIcon name="phone" />(02) 8123 4567</a></section><section className="rounded-card bg-accent-subtle p-5"><h2 className="text-label-m">ⓘ &nbsp; Good to know</h2><p className="mt-2 text-body-s text-secondary">You can change your mind. Withdraw consent or update reminders any time from Settings.</p></section></aside>
  </div></RegistrationShell>;
};

export { ClinicAgreementScreen };
