"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { Button } from "@/shared/ui";
import { AuthShell } from "./auth-shell";
import { AuthIcon } from "./auth-icon";
import { useAuthPreview } from "./auth-preview-provider";
import { requestResetLink } from "../password-reset/client";
const CheckEmailScreen = () => {
  const { email } = useAuthPreview(); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [cooldown, setCooldown] = useState(60); const [url, setUrl] = useState<string | null>(null);
  const loadDemo = async () => { const message = await fetchApi("/api/password-reset/message", { schema: z.object({ url: z.string().nullable() }).nullable() }); setUrl(message?.url ?? null); };
  useEffect(() => { let active = true; void fetchApi("/api/password-reset/message", { schema: z.object({ url: z.string().nullable() }).nullable() }).then((message) => { if (active) setUrl(message?.url ?? null); }).catch(() => undefined); const interval = window.setInterval(() => setCooldown((value) => Math.max(0, value - 1)), 1000); return () => { active = false; window.clearInterval(interval); }; }, []);
  const resend = async () => { if (busy || !email || cooldown > 0) return; setBusy(true); setError(""); try { await requestResetLink(email); setCooldown(60); await loadDemo(); } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not request another link."); } finally { setBusy(false); } };
  return <AuthShell><div className="mx-auto mb-6 flex size-18 items-center justify-center rounded-full bg-accent-subtle"><AuthIcon name="mail" /></div><div className="text-center"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">Check your email</h1><p className="mt-2 wrap-break-word text-body-l text-secondary">Request received{email && ` for ${email}`}. If this matches an active account, check its inbox for a reset link. Links expire after 30 minutes.</p><p className="mt-2 text-caption text-tertiary">Delivery can be delayed. This page does not confirm whether an account exists or an email was delivered.</p></div>{url && <div className="mt-4 rounded-control bg-brand-subtle p-3"><p className="text-body-s">Private demo outbox. No email was sent.</p><a href={url} className="text-brand-foreground underline">Open demo reset link</a></div>}<Link href="/login" className="mt-6 flex h-12 items-center justify-center rounded-control bg-brand px-5 text-button-m text-on-brand">Back to log in</Link><Button variant="ghost" className="mt-4 w-full" disabled={!email || busy || cooldown > 0} onClick={() => void resend()}>{cooldown > 0 ? `Send again in ${cooldown}s` : busy ? "Requesting…" : "Send again"}</Button>{!email && <Link href="/forgot-password" className="mt-3 block text-center text-brand-foreground underline">Enter your email again</Link>}{error && <p role="alert" className="mt-3 text-danger-foreground">{error}</p>}</AuthShell>;
};
export { CheckEmailScreen };
