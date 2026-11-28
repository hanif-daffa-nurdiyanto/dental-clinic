"use client";

import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { Button } from "@/shared/ui";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { useDemoSession } from "./demo-provider";

const resetSchema = z.object({ workspaceId: z.string(), expiresAt: z.string() });
const DemoToolbar = () => {
  const { enabled, refreshWorkspace } = useDemoSession();
  const scope = useQueryScope();
  const client = useQueryClient();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reset = async () => {
    if (!scope?.workspaceId || busy) return;
    setBusy(true); setError("");
    try {
      await client.cancelQueries();
      await fetchApi("/api/demo/reset", { method: "POST", body: { confirm: true }, schema: resetSchema });
      refreshWorkspace();
      dialog.current?.close();
      router.replace("/"); router.refresh();
    } catch { setError("Reset failed or is cooling down. Wait a minute and try again."); }
    finally { setBusy(false); }
  };
  // Cleanup on provider scope change clears the entire previous client.
  if (!enabled) return null;
  return <>
    <aside aria-label="Demo mode" className="mx-4 my-4 flex max-w-[calc(100%-2rem)] flex-wrap items-center gap-3 rounded-control border border-line-brand bg-brand px-4 py-3 text-on-brand shadow-dialog lg:fixed lg:right-4 lg:bottom-4 lg:z-30 lg:m-0 print:hidden"><span className="text-label-s">Demo mode</span><span className="text-caption">Use synthetic data only.</span>{scope?.workspaceId && <button type="button" onClick={() => { setError(""); dialog.current?.showModal(); }} className="rounded-control-sm border border-current px-2 py-1 text-caption">Reset demo</button>}</aside>
    <dialog ref={dialog} aria-labelledby="demo-reset-title" className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-card border border-line bg-surface p-6 text-foreground shadow-dialog backdrop:bg-inverse/40" onCancel={(event) => { if (busy) event.preventDefault(); }}><h2 id="demo-reset-title" className="text-heading-2">Reset your demo?</h2><p className="text-secondary">Your changes will be replaced with fresh sample data. Other visitors are unaffected.</p>{error && <p role="alert" className="text-danger-foreground">{error}</p>}<div className="flex justify-end gap-3"><Button variant="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Keep exploring</Button><Button disabled={busy} onClick={() => { void reset(); }}>{busy ? "Resetting…" : "Reset my demo"}</Button></div></dialog>
  </>;
};

export { DemoToolbar };
