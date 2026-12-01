"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { authClient } from "../auth-client";
import { useState } from "react";
import { useDemoEntry } from "@/modules/demo/client";
import { requestResetLink } from "../password-reset/client";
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
  const demo = useDemoEntry("login");
  const session = authClient.useSession();
  const availability = useQuery({ queryKey: ["password-reset-capability"], queryFn: ({ signal }) => fetchApi("/api/password-reset/request", { signal, schema: z.object({ available: z.boolean(), demo: z.boolean() }) }), staleTime: 30000 });
  const [edited, setEdited] = useState(false);
  const value = edited ? email : email || (demo.entry && !demo.entry.active ? demo.entry.credentials.email : session.data?.user.email ?? "");
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const submit = async () => { if (busy) return; setBusy(true); setError(""); try { await requestResetLink(value); setEmail(value); router.push("/check-your-email"); } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not request a reset link."); } finally { setBusy(false); } };

  return (
    <AuthShell><div className="text-center"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">Forgot your password?</h1><p className="mt-2 text-body-l text-secondary">Enter the email you signed up with and we’ll send you a link to set a new one.</p></div><form className="mt-6" onSubmit={(event) => { event.preventDefault(); void submit(); }}><div className="relative"><Input label="Email address" name="email" type="email" autoComplete="email" required value={value} onChange={(event) => { setEdited(true); setEmail(event.target.value); }} className="pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="email" /></span></div>{(availability.isError || availability.data?.available === false) && <p role="status" className="mt-3 text-secondary">Password reset is temporarily unavailable. Please try again later.</p>}{error && <p role="alert" className="mt-3 text-danger-foreground">{error}</p>}<Button disabled={busy || demo.loading || !availability.data?.available} size="lg" type="submit" className="mt-6 w-full">{busy ? "Requesting…" : "Send reset link"}</Button></form><Link href="/login" className="mt-6 flex items-center justify-center gap-2 text-label-m text-brand-foreground hover:underline"><Image src="/appointment-detail/back.svg" width={16} height={16} alt="" aria-hidden="true" />Back to log in</Link></AuthShell>
  );
};

export { ForgotPasswordScreen };
