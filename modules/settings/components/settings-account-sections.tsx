import { LogoutButton } from "@/modules/auth/client";
import { useState, type ReactNode } from "react";
import { Button, Toggle } from "@/shared/ui";
import { SettingsIcon } from "./settings-icon";
import { SettingsAccountDialog, type SettingsAccountAction } from "./settings-account-action";

const AccountRow = ({ icon, title, description, children }: { icon: "lock-brand" | "shield-brand" | "user-brand" | "agreement" | "download" | "logout"; title: string; description: string; children: ReactNode }) => (
  <div className="flex items-center gap-3.5 py-3.5"><span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-brand-subtle"><SettingsIcon name={icon} /></span><div className="min-w-0 flex-1"><h3 className="text-label-m">{title}</h3><p className="mt-0.5 text-caption text-tertiary">{description}</p></div>{children}</div>
);

const SettingsAccountSections = () => {
  const [action, setAction] = useState<SettingsAccountAction | null>(null);
  const [twoStep, setTwoStep] = useState(false);
  const [securityChanged, setSecurityChanged] = useState(false);

  return <>
    <section id="sign-in-security" aria-labelledby="security-title" className="scroll-mt-42 rounded-card border border-line bg-surface p-5 sm:p-7 lg:scroll-mt-25"><h2 id="security-title" className="font-editorial text-[28px] leading-[34px]">Sign-in and security</h2><div className="mt-3 divide-y divide-line-subtle"><AccountRow icon="lock-brand" title="Password" description="Last changed 2 October 2026"><Button size="sm" variant="secondary" onClick={() => setAction("password")}>Change</Button></AccountRow><AccountRow icon="shield-brand" title="Two-step sign-in" description="Get a code by text when you log in"><Toggle label="Two-step sign-in" checked={twoStep} onChange={(checked) => { setTwoStep(checked); setSecurityChanged(true); }} /></AccountRow><AccountRow icon="user-brand" title="Google sign-in" description="Not connected"><Button size="sm" variant="secondary" onClick={() => setAction("google")}>Connect</Button></AccountRow></div>{securityChanged && <p role="status" className="mt-2 text-body-s text-secondary">Two-step sign-in {twoStep ? "enabled" : "disabled"} in this preview only. Your account security has not changed.</p>}</section>
    <section id="privacy-data" aria-labelledby="privacy-title" className="scroll-mt-42 rounded-card border border-line bg-surface p-5 sm:p-7 lg:scroll-mt-25"><h2 id="privacy-title" className="font-editorial text-[28px] leading-[34px]">Privacy and data</h2><div className="mt-3 divide-y divide-line-subtle"><AccountRow icon="agreement" title="Clinic agreement" description="Signed 2 October 2026"><Button size="sm" variant="secondary" onClick={() => setAction("agreement")}>View</Button></AccountRow><AccountRow icon="download" title="Download my data" description="A copy of your profile, visits and record"><Button size="sm" variant="secondary" onClick={() => setAction("request")}>Request</Button></AccountRow><AccountRow icon="logout" title="Log out" description="Sign out on this device"><LogoutButton className="inline-flex h-8 shrink-0 items-center justify-center rounded-control-sm border border-line-strong bg-surface px-3 text-button-s hover:bg-subtle">Log out</LogoutButton></AccountRow><div className="flex items-center justify-between gap-4 pt-5"><div><h3 className="text-label-m text-danger-foreground">Close my account</h3><p className="mt-0.5 text-caption text-tertiary">Your dental record is kept by the clinic as the law requires.</p></div><Button variant="danger" size="sm" onClick={() => setAction("close")}>Close account</Button></div></div></section>
    {action && <SettingsAccountDialog action={action} onClose={() => setAction(null)} />}
  </>;
};

export { SettingsAccountSections };
