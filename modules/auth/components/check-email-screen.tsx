"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "./auth-shell";
import { AuthIcon } from "./auth-icon";
import { useAuthPreview } from "./auth-preview-provider";

const CheckEmailScreen = () => {
  const { email } = useAuthPreview();
  const [resent, setResent] = useState(false);

  return (
    <AuthShell><div className="mx-auto mb-6 flex size-18 items-center justify-center rounded-full bg-accent-subtle"><AuthIcon name="mail" /></div><div className="text-center"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">Check your email</h1><p className="mt-2 break-words text-body-l text-secondary">We sent a reset link to {email}. It expires in 30 minutes.</p><p className="mt-2 text-caption text-tertiary">Preview only — no email was sent.</p></div><Link href="/login" className="mt-6 flex h-12 items-center justify-center rounded-control bg-brand px-5 text-button-m text-on-brand hover:opacity-90">Back to log in</Link><p className="mt-6 text-center text-secondary">Didn’t get it? <button type="button" onClick={() => setResent(true)} className="ml-1 text-label-m text-brand-foreground hover:underline">Send again</button></p>{resent && <p role="status" className="mt-3 text-center text-body-s text-secondary">Reset link preview requested again. No email was sent.</p>}</AuthShell>
  );
};

export { CheckEmailScreen };
