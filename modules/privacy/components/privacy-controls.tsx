"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Button, Input } from "@/shared/ui";
import { fetchApi } from "@/shared/api/fetch-api";
import { apiErrorSchema } from "@/shared/api/contracts";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { clearSessionCache } from "@/shared/query/query-client";
import { authClient } from "@/modules/auth/auth-client";
import { privacyRequestSchema, privacyStatusSchema } from "../contracts";

const PrivacyControls = () => {
  const scope = useQueryScope(); const client = useQueryClient();
  const [action, setAction] = useState<"export" | "close" | null>(null); const [password, setPassword] = useState(""); const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false); const [error, setError] = useState(""); const busy = useRef(false); const requestKey = useRef<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const key = scope ? queryKeys.resource(scope, "self", "privacy") : ["anonymous", "privacy"];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => fetchApi("/api/privacy/exports", { schema: privacyStatusSchema, signal }), enabled: Boolean(scope), staleTime: 30_000 });
  useEffect(() => { if (action) dialog.current?.showModal(); }, [action]);
  const begin = (next: "export" | "close") => { if (busy.current) return; requestKey.current = crypto.randomUUID(); setPassword(""); setConfirmation(""); setError(""); setAction(next); };
  const finishClosure = async () => {
    await authClient.signOut().catch(() => undefined); await clearSessionCache(client); window.location.replace("/account-closed");
  };
  const submit = async () => {
    if (busy.current || !action || !password || (action === "close" && confirmation !== "CLOSE")) return;
    busy.current = true; setPending(true); setError("");
    try {
      const body = { requestKey: requestKey.current, password, ...(action === "close" && { confirmation }) };
      if (action === "close") { await fetchApi("/api/privacy/close", { method: "POST", body, schema: z.object({ closed: z.literal(true) }) }); await finishClosure(); return; }
      await fetchApi("/api/privacy/exports", { method: "POST", body, schema: privacyRequestSchema });
      setPassword(""); dialog.current?.close(); await client.invalidateQueries({ queryKey: key });
    } catch (failure) {
      if (action === "close") { const session = await authClient.getSession().catch(() => null); if (session && !session.error && !session.data) { await finishClosure(); return; } }
      setError(failure instanceof Error ? failure.message : "The request could not be confirmed. Reload its status before trying again.");
      void query.refetch();
    } finally { busy.current = false; setPending(false); }
  };
  const download = async (url: string) => {
    if (busy.current) return; busy.current = true; setPending(true); setError("");
    try {
      const response = await fetch(url, { credentials: "same-origin", cache: "no-store", redirect: "error" });
      if (!response.ok) { const parsed = apiErrorSchema.safeParse(await response.json().catch(() => null)); throw new Error(parsed.success ? parsed.data.error.message : "Could not download the export."); }
      if (!response.headers.get("content-type")?.startsWith("application/json")) throw new Error("The export response was invalid.");
      const blob = await response.blob(); const href = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = href; anchor.download = "patient-data.json"; anchor.click(); setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not download the export."); void query.refetch(); }
    finally { busy.current = false; setPending(false); }
  };
  return <div className="space-y-5 py-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-label-m">Download my data</h3><p className="mt-1 text-caption text-tertiary">Private JSON copy of your profile, visits and record. Available for 24 hours; files and photo are downloaded separately.</p></div><Button size="sm" variant="secondary" disabled={!scope || !query.data?.canVerifyPassword || pending} onClick={() => begin("export")}>Request my data</Button></div>
    {query.data && !query.data.canVerifyPassword && <p className="text-body-s text-secondary">This Google-only account has no password for export verification. <Link href="/forgot-password" className="text-brand-foreground underline">Set a password through email reset</Link> to enable password verification.</p>}
    {!query.data && !query.isError && <p role="status" className="text-body-s text-secondary">Loading privacy requests…</p>}
    {query.isError && <p role="alert" className="text-body-s">Could not load privacy requests. <button type="button" onClick={() => void query.refetch()} className="underline">Try again</button></p>}
    {query.data?.requests.length === 0 && <p className="text-body-s text-secondary">No data requests yet.</p>}
    {query.data && query.data.requests.length > 0 && <ul aria-label="Data requests" className="space-y-3">{query.data.requests.map((row) => <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-line p-3"><div className="min-w-0"><p className="text-label-m">{row.kind === "EXPORT" ? "Data export" : "Account closure"} · {row.status === "READY" ? "Ready" : row.status === "EXPIRED" ? "Expired" : "Closed in demo"}</p><p className="text-caption text-tertiary">Requested {new Date(row.createdAt).toLocaleString()}{row.expiresAt && ` · Expires ${new Date(row.expiresAt).toLocaleString()}`}</p></div>{row.downloadUrl && <Button size="sm" variant="secondary" disabled={pending} onClick={() => void download(row.downloadUrl!)}>Download JSON</Button>}</li>)}</ul>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5"><div><h3 className="text-label-m text-danger-foreground">Close my account</h3><p className="mt-1 text-caption text-tertiary">{query.data?.canCloseDemo ? "Demo only: close portal access and revoke every session. Clinical records are not deleted by this action." : "Live closure is unavailable until the clinic approves its retention policy. Your account remains active."}</p></div><Button variant="danger" size="sm" disabled={!query.data?.canCloseDemo || pending} onClick={() => begin("close")}>Close account</Button></div>
    {error && !action && <p role="alert" className="text-danger-foreground">{error}</p>}
    {action && <dialog ref={dialog} onCancel={(event) => { if (pending) event.preventDefault(); }} onClose={() => { setAction(null); setPassword(""); }} aria-labelledby="privacy-dialog-title" className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-card border border-line bg-surface p-6 text-foreground shadow-dialog backdrop:bg-inverse/40"><form onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-4"><h2 id="privacy-dialog-title" className="text-heading-2">{action === "export" ? "Request my data" : "Close demo account"}</h2><p className="text-body-s text-secondary">{action === "export" ? "Verify your current password to create a private export. No email is sent." : "This closes only this synthetic demo account and signs out all devices. Clinical records remain until normal demo cleanup. Download your data first if you need a copy."}</p><Input label="Current password" type="password" autoComplete="current-password" required maxLength={128} value={password} disabled={pending} onChange={(event) => setPassword(event.target.value)} />{action === "close" && <Input label="Type CLOSE to confirm" autoComplete="off" required value={confirmation} disabled={pending} onChange={(event) => setConfirmation(event.target.value)} />}{error && <p role="alert" className="text-danger-foreground">{error}</p>}<div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" disabled={pending} onClick={() => dialog.current?.close()}>Cancel</Button><Button type="submit" variant={action === "close" ? "danger" : "primary"} disabled={pending || password.length === 0 || (action === "close" && confirmation !== "CLOSE")}>{pending ? "Processing…" : action === "close" ? "Close demo account" : "Create export"}</Button></div></form></dialog>}
  </div>;
};
export { PrivacyControls };
