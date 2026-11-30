import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AuthPageFrame } from "./auth-page-frame";
import { authBackgroundStyle } from "./auth-background-style";

const steps = ["Your account", "Clinic agreement", "Health check"];

const RegistrationShell = ({ step, children, saveAction, footnote }: { step: number; children: ReactNode; saveAction?: ReactNode; footnote?: string }) => (
  <AuthPageFrame headerAction={
    <header aria-label="Registration header" style={authBackgroundStyle} className="sticky top-0 z-20 bg-app print:hidden">
      <div className="relative flex h-20 items-center justify-between px-4 sm:px-12">
        {step === 3 && <Link href="/login" className="flex items-center gap-2 text-logo"><Image src="/portal/logo-mark.svg" width={32} height={32} alt="ToothTrackr" /><span className="hidden sm:inline">ToothTrackr</span></Link>}
        {step > 1 ? <div className="ml-auto flex items-center gap-3 text-body-s">{saveAction ?? <><span className="text-tertiary">Preview draft</span><Link href="/login" className="inline-flex h-8 items-center rounded-control-sm border border-line-strong bg-surface px-3 text-button-s">Save and exit</Link></>}</div> : <a href="tel:+63281234567" className="ml-auto text-body-s text-secondary">Need help? Call (02) 8123 4567</a>}
      </div>
      <div className="flex h-22 items-center justify-center px-4"><div className="w-full">
        <ol aria-label="Registration progress" className="mx-auto flex max-w-[525px] items-center justify-center gap-2 sm:gap-3">{steps.map((label, index) => <li key={label} aria-current={step === index + 1 ? "step" : undefined} className="flex min-w-0 items-center gap-2 sm:gap-3"><span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-caption ${index + 1 < step ? "bg-accent text-brand" : index + 1 === step ? "bg-brand text-on-brand" : "border border-line-strong bg-surface text-tertiary"}`}>{index + 1 < step ? "✓" : index + 1}</span><span className={`text-caption sm:whitespace-nowrap sm:text-body-m ${index + 1 > step ? "text-tertiary" : "text-foreground"}`}>{label}</span>{index < 2 && <span aria-hidden="true" className={`hidden h-px w-10 shrink-0 sm:block ${index + 1 < step ? "bg-line-brand" : "bg-line"}`} />}</li>)}</ol>
      </div></div>
    </header>
  }>
    <main id="main-content" className="mx-auto w-full max-w-[1152px] px-4 pb-12 print:p-0">

      {children}
      <p className="mt-6 text-center text-caption text-tertiary">{footnote ?? "Health answers in this preview stay in this flow until refresh or leaving for the portal. These answers are not saved to your record."}</p>
    </main>
  </AuthPageFrame>
);

const RegistrationHeading = ({ title, description }: { title: string; description: string }) => (
  <div className="text-center"><div className="mt-4 mb-8 flex justify-center"><Image src="/portal/logo-mark.svg" width={72} height={72} alt="ToothTrackr" priority /></div><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">{title}</h1><p className="mt-2 text-body-l text-secondary">{description}</p></div>
);

export { RegistrationShell, RegistrationHeading };
