"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useDemoEntry, useDemoSession } from "@/modules/demo/client";
import { ApiError } from "@/shared/api/contracts";
import { accountProfileSchema } from "@/modules/onboarding/account-contracts";
import { accountResultSchema, onboardingDraftDtoSchema } from "@/modules/onboarding/draft-contracts";
import { demoWorkspaceSchema } from "@/modules/demo/contracts";
import { fetchApi } from "@/shared/api/fetch-api";
import { authClient } from "../auth-client";
import { Button, Input } from "@/shared/ui";
import { RegistrationHeading, RegistrationShell } from "./registration-shell";
import { useRegistration } from "./registration-provider";
import { AuthIcon } from "./auth-icon";
import type { AccountDraft } from "../data/registration-data";

const CreateAccountScreen = () => {
  const router = useRouter();
  const { account: storedAccount, setAccount, authenticated, draftLoading, draftError, version, completed, resumePath } = useRegistration();
  const { refetch } = authClient.useSession();
  const demo = useDemoEntry("register");
  const { refreshWorkspace } = useDemoSession();
  const prepared = demo.entry && !demo.entry.active ? demo.entry : null;
  const account = storedAccount.email ? storedAccount : prepared?.account ?? storedAccount;
  const [passwordInput, setPassword] = useState<string | null>(null);
  const password = passwordInput ?? prepared?.credentials.password ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const update = (key: keyof AccountDraft, value: string) => setAccount({ ...account, [key]: value });
  const requirements = [{ label: "8+ characters", valid: password.length >= 8 }, { label: "One number", valid: /[0-9]/.test(password) }, { label: "One symbol", valid: /[^A-Za-z0-9\s]/.test(password) }];
  const strength = requirements.filter((item) => item.valid).length;
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((!authenticated && strength !== 3) || busy || draftLoading) return;
    setError("");
    const checked = accountProfileSchema.safeParse(account);
    if (!checked.success) { setError("Check your name, valid date of birth, email and international mobile number."); return; }
    setBusy(true);
    try {
      let expectedVersion = version;
      if (!authenticated && demo.enabled) {
        if (!prepared || account.email !== prepared.credentials.email || password !== prepared.credentials.password) { setError("For this demo, keep the generated email and password."); return; }
        const result = await authClient.signIn.email({ email: account.email, password });
        if (result.error) { setError("The demo account could not be opened. Refresh and try again."); return; }
        await fetchApi("/api/demo/activate", { method: "POST", body: { kind: "register" }, schema: demoWorkspaceSchema });
        const saved = await fetchApi("/api/onboarding/draft", { schema: onboardingDraftDtoSchema });
        expectedVersion = saved?.version ?? null;
      }
      const result = await fetchApi("/api/onboarding/account", { method: "POST", body: { ...checked.data, ...(!authenticated && !demo.enabled && { password }), expectedVersion }, schema: accountResultSchema });
      setPassword("");
      await refetch({ query: { disableCookieCache: true } });
      refreshWorkspace();
      router.replace(result.path); router.refresh();
    } catch (failure) { setError(failure instanceof ApiError ? failure.code === "DRAFT_CONFLICT" ? "This draft changed in another tab. Refresh before saving again." : failure.message : "Could not save your account. Please try again."); }
    finally { setBusy(false); }
  };

  return <RegistrationShell step={1}><section className="mx-auto max-w-[560px] rounded-[24px] border border-line bg-surface p-6 shadow-[0_4px_16px_#13191814] sm:p-10"><RegistrationHeading title="Create your patient account" description="Three short steps, about 4 minutes. You only do this once." />{demo.enabled && <p aria-live="polite" className="mt-4 rounded-control bg-brand-subtle p-3 text-caption text-brand-foreground">{demo.loading ? "Preparing sample registration details…" : demo.entry?.active ? "Your session is active. Saved account details can be continued below." : "A private demo account is ready. Keep the generated email and password, then continue to preview agreement and health forms."}</p>}{completed && <p className="mt-4"><Link href="/" className="text-brand-foreground hover:underline">Your account is ready. Open your portal.</Link></p>}{authenticated && !completed && <p className="mt-4"><Link href={resumePath} className="text-brand-foreground hover:underline">Resume saved onboarding →</Link></p>}{draftError && <p role="alert" className="mt-3 text-danger-foreground">Could not load the saved account. Refresh before continuing.</p>}{(error || demo.error) && <p role="alert" className="mt-3 text-danger-foreground">{error || demo.error}</p>}<form className="mt-6 space-y-4" onSubmit={(event) => { void submit(event); }}>
    <div className="grid gap-4 sm:grid-cols-2"><Input label="First name" autoComplete="given-name" required maxLength={100} value={account.firstName} onChange={(event) => update("firstName", event.target.value)} /><Input label="Last name" autoComplete="family-name" required maxLength={100} value={account.lastName} onChange={(event) => update("lastName", event.target.value)} /><Input label="Date of birth" type="date" autoComplete="bday" min="1900-01-01" required value={account.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} /><Input label="Mobile number" helperText="Use an international number, e.g. +63 917 555 0142." type="tel" autoComplete="tel" required maxLength={40} value={account.mobile} onChange={(event) => update("mobile", event.target.value)} /></div>
    <Input label="Email address" type="email" autoComplete="email" readOnly={authenticated || Boolean(prepared)} required value={account.email} onChange={(event) => update("email", event.target.value)} helperText="We send appointment reminders here." />
    {!authenticated && <div><div className="relative"><Input label="Create a password" type={visible ? "text" : "password"} autoComplete="new-password" required minLength={8} pattern="(?=.*[0-9])(?=.*[^A-Za-z0-9\s]).{8,}" title="Use at least 8 characters, one number and one symbol." value={password} onChange={(event) => setPassword(event.target.value)} className="pr-12 pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="lock" /></span><button type="button" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute right-2 bottom-1.5 flex size-8 items-center justify-center rounded-control"><AuthIcon name="eye" /></button></div><div aria-hidden="true" className="mt-3 flex gap-1.5">{[0, 1, 2, 3].map((index) => <span key={index} className={`h-1 flex-1 rounded-full ${index < strength ? "bg-[#12a875]" : "bg-muted"}`} />)}</div><ul aria-label="Password requirements" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-caption">{requirements.map((item) => <li key={item.label} className={item.valid ? "text-brand-foreground" : "text-tertiary"}><span aria-hidden="true">{item.valid ? "✓" : "×"} </span>{item.label}<span className="sr-only">{item.valid ? ": met" : ": not met"}</span></li>)}</ul></div>}
    <Button type="submit" size="lg" disabled={busy || demo.loading || draftLoading || draftError || completed} className="mt-2 w-full">{busy ? "Preparing…" : "Continue"} <span aria-hidden="true">→</span></Button>
  </form><p className="mt-6 text-center text-secondary">Already a patient? <Link href="/login" className="ml-1 text-label-m text-brand-foreground hover:underline">Log in</Link></p></section></RegistrationShell>;
};

export { CreateAccountScreen };
