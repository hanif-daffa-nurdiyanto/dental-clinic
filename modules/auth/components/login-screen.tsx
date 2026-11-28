"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Input } from "@/shared/ui";
import { AuthShell } from "./auth-shell";
import { AuthIcon } from "./auth-icon";

const LoginScreen = () => {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <AuthShell login>
      <div className="text-center"><h1 className="font-editorial text-[36px] leading-[44px] tracking-[-0.02em]">Welcome back</h1><p className="mt-2 text-body-l text-secondary">Log in to book visits and see your dental record.</p></div>
      <form className="mt-6" onSubmit={(event) => { event.preventDefault(); router.replace("/"); }}>
        <div className="relative"><Input label="Email address" type="email" name="email" autoComplete="username" required defaultValue="andrea.reyes@gmail.com" className="pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="email" /></span></div>
        <div className="relative mt-4"><Input label="Password" type={visible ? "text" : "password"} name="password" autoComplete="current-password" required minLength={8} placeholder="At least 8 characters" className="pr-12 pl-10.5" /><span className="pointer-events-none absolute bottom-3.5 left-3.5"><AuthIcon name="lock" /></span><button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} className="absolute right-2 bottom-1.5 flex size-8 items-center justify-center rounded-control focus-visible:shadow-focus"><AuthIcon name="eye" /></button></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2 text-body-m"><input type="checkbox" defaultChecked className="size-5 accent-brand" />Keep me logged in</label><Link href="/forgot-password" className="text-label-m text-brand-foreground hover:underline">Forgot password?</Link></div>
        <Button type="submit" size="lg" className="mt-6 w-full">Log in</Button>
      </form>
      <div className="my-6 flex items-center gap-3 text-caption text-tertiary"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <Button variant="secondary" size="lg" className="w-full" onClick={() => { setNotice("Google sign-in is not connected in this preview. Use the email and password form to open Home."); dialog.current?.showModal(); }}>Continue with Google</Button>
      <p className="mt-6 text-center text-secondary">New patient? <Link href="/create-account" className="ml-1 text-label-m text-brand-foreground hover:underline">Create an account</Link></p>
      <dialog ref={dialog} aria-label="Login preview information" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md space-y-5 rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40"><p>{notice}</p><Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button></dialog>
    </AuthShell>
  );
};

export { LoginScreen };
