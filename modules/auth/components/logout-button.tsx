"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { clearSessionCache } from "@/shared/query/query-client";
import { authClient } from "../auth-client";

const LogoutButton = ({ children, className = "", onLoggedOut }: { children: ReactNode; className?: string; onLoggedOut?: () => void }) => {
  const client = useQueryClient();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const signOut = async () => {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      await clearSessionCache(client);
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign-out failed.");
      await clearSessionCache(client);
      onLoggedOut?.();
      router.replace("/login");
      router.refresh();
    } catch {
      setFailed(true);
    } finally { setPending(false); }
  };
  return <><button type="button" disabled={pending} aria-busy={pending} onClick={() => { void signOut(); }} className={`${className} disabled:cursor-wait disabled:opacity-60`}>{children}</button>{failed && <p role="alert" className="mt-2 text-body-s text-danger-foreground">Could not log out. Please try again.</p>}</>;
};

export { LogoutButton };
