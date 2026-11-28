"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button, PortalIcon } from "@/shared/ui";
import { authBackgroundStyle } from "./auth-background-style";
import { useDemoEnabled } from "@/modules/demo/client";

const AuthPageFrame = ({ children, headerAction }: { children: ReactNode; headerAction?: ReactNode }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [notice, setNotice] = useState("");
  const demoEnabled = useDemoEnabled();

  return (
    <div style={authBackgroundStyle} className="relative isolate flex min-h-dvh flex-1 flex-col overflow-clip bg-app print:bg-none!">
      {headerAction || <a href="tel:+63281234567" className="print:hidden absolute top-7 right-4 flex items-center gap-2 text-body-s text-secondary sm:top-8 sm:right-12"><PortalIcon name="phone" />Need help? Call (02) 8123 4567</a>}
      {children}
      <footer className="print:hidden space-y-1 px-4 pb-4 text-center text-caption text-tertiary"><p>© 2026 ToothTrackr Dental Clinic · <button type="button" onClick={() => { setNotice("Privacy"); dialog.current?.showModal(); }} className="hover:underline">Privacy</button> · <button type="button" onClick={() => { setNotice("Terms"); dialog.current?.showModal(); }} className="hover:underline">Terms</button></p>{demoEnabled && <p>Demo mode · Temporary synthetic accounts. Demo entry sends no email or SMS.</p>}</footer>
      <dialog ref={dialog} aria-labelledby="auth-policy-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md space-y-5 rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40"><h2 id="auth-policy-title" className="text-heading-2">{notice}</h2><p className="text-secondary">This document is not included in the design preview.</p><Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button></dialog>
    </div>
  );
};

export { AuthPageFrame };
