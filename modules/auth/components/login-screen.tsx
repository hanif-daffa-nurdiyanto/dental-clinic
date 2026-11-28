"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDemoEntry, useDemoSession } from "@/modules/demo/client";
import { demoWorkspaceSchema } from "@/modules/demo/contracts";
import { fetchApi } from "@/shared/api/fetch-api";
import { clearSessionCache } from "@/shared/query/query-client";
import { authClient } from "../auth-client";
import { Button, Input } from "@/shared/ui";
import { AuthShell } from "./auth-shell";
import { AuthIcon } from "./auth-icon";
import { z } from "zod";
import { ApiError } from "@/shared/api/contracts";
import { LogoutButton } from "./logout-button";

const destinationSchema = z.object({ path: z.string() });
const LoginScreen = ({ returnTo = "/" }: { returnTo?: string }) => {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const demo = useDemoEntry("login");
  const { refreshWorkspace } = useDemoSession();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const credentials = demo.entry && !demo.entry.active ? demo.entry.credentials : null;
  const continueSession = async () => {
    const { path } = await fetchApi(`/api/auth/destination?returnTo=${encodeURIComponent(returnTo)}`, { schema: destinationSchema });
    refreshWorkspace();
    router.replace(path); router.refresh();
  };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await clearSessionCache(client);
      const result = await authClient.signIn.email({ email: String(fields.get("email")), password: String(fields.get("password")), rememberMe: fields.get("remember") === "on" });
      if (result.error) { setError("Email or password is incorrect. Please try again."); return; }
      if (demo.enabled) await fetchApi("/api/demo/activate", { method: "POST", body: { kind: "login" }, schema: demoWorkspaceSchema });
      await continueSession();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 403) { router.replace("/access-unavailable"); return; }
      setError("Could not finish logging in. Please try again.");
    }
    finally { setBusy(false); }
  };

  return (
    <AuthShell login>
      <div className="text-center"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">Welcome back</h1><p className="mt-2 text-body-l text-secondary">Log in to book visits and see your dental record.</p></div>
      {demo.enabled && <p aria-live="polite" className="mt-4 rounded-control bg-brand-subtle p-3 text-caption text-brand-foreground">{demo.loading ? "Preparing your private demo…" : demo.entry?.active ? "You already have an active session. Continue to the portal below." : "Demo credentials are filled in for you. Click Log in to explore your private sample data. No messages are sent by demo entry."}</p>}
      {demo.entry?.active && <div className="mt-4 space-y-3"><Button disabled={busy} className="w-full" onClick={() => { setBusy(true); void continueSession().catch(() => router.replace("/access-unavailable")).finally(() => setBusy(false)); }}>Continue to portal</Button><LogoutButton className="text-brand-foreground hover:underline">Log out of current account</LogoutButton></div>}
      {(error || demo.error) && <p role="alert" className="mt-3 text-body-s text-danger-foreground">{error || demo.error}</p>}
      <form key={credentials?.email ?? "normal"} className="mt-6" onSubmit={(event) => { void submit(event); }}>
        <div className="relative"><Input label="Email address" type="email" name="email" autoComplete={credentials ? "off" : "username"} required defaultValue={credentials?.email ?? ""} className="pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="email" /></span></div>
        <div className="relative mt-4"><Input label="Password" type={visible ? "text" : "password"} name="password" autoComplete={credentials ? "off" : "current-password"} required minLength={8} defaultValue={credentials?.password ?? ""} placeholder="At least 8 characters" className="pr-12 pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="lock" /></span><button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} className="absolute right-2 bottom-1.5 flex size-8 items-center justify-center rounded-control focus-visible:shadow-focus"><AuthIcon name="eye" /></button></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2 text-body-m"><input name="remember" type="checkbox" defaultChecked className="size-5 accent-brand" />Keep me logged in</label><Link href="/forgot-password" className="text-label-m text-brand-foreground hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" disabled={busy || demo.loading || Boolean(demo.entry?.active)} className="mt-6 w-full">{busy ? "Logging in…" : "Log in"}</Button>
      </form>
      <div className="my-6 flex items-center gap-3 text-caption text-tertiary"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <Button variant="secondary" size="lg" className="w-full" onClick={() => { setNotice("Google sign-in is not connected in this preview. Use the email and password form to open Home."); dialog.current?.showModal(); }}>Continue with Google</Button>
      <p className="mt-6 text-center text-secondary">New patient? <Link href="/create-account" className="ml-1 text-label-m text-brand-foreground hover:underline">Create an account</Link></p>
      <dialog ref={dialog} aria-label="Login preview information" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md space-y-5 rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40"><p>{notice}</p><Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button></dialog>
    </AuthShell>
  );
};

export { LoginScreen };
