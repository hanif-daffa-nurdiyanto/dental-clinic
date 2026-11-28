"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button, Input } from "@/shared/ui";
import { AuthShell } from "./auth-shell";
import { AuthIcon } from "./auth-icon";
import { useAuthPreview } from "./auth-preview-provider";

const ForgotPasswordScreen = () => {
  const router = useRouter();
  const { email, setEmail } = useAuthPreview();

  return (
    <AuthShell><div className="text-center"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">Forgot your password?</h1><p className="mt-2 text-body-l text-secondary">Enter the email you signed up with and we’ll send you a link to set a new one.</p></div><form className="mt-6" onSubmit={(event) => { event.preventDefault(); router.push("/check-your-email"); }}><div className="relative"><Input label="Email address" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="email" /></span></div><Button size="lg" type="submit" className="mt-6 w-full">Send reset link</Button></form><Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-label-m text-brand-foreground hover:underline"><Image src="/appointment-detail/back.svg" width={16} height={16} alt="" aria-hidden="true" />Back to log in</Link></AuthShell>
  );
};

export { ForgotPasswordScreen };
