"use client";
import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/shared/ui";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { authClient } from "../auth-client";
import { safePortalPath } from "../redirects";
import { googleStatusSchema } from "./contracts";
const GoogleControl = ({ settings = false, returnTo = "/" }: { settings?: boolean; returnTo?: string }) => {
  const scope = useQueryScope(); const client = useQueryClient();
  const key = scope ? [...queryKeys.session(scope), "google-connection"] : ["anonymous", "google-connection"];
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => fetchApi("/api/auth/google", { schema: googleStatusSchema, signal }), enabled: !settings || Boolean(scope), staleTime: 30_000 });
  const [busy, setBusy] = useState(false); const flight = useRef(false); const [error, setError] = useState(""); const [simulation, setSimulation] = useState(false); const dialog = useRef<HTMLDialogElement>(null);
  const status = query.data;
  const start = async () => {
    if (flight.current || !status) return;
    if (status.demo) { setSimulation(true); return; }
    flight.current = true; setBusy(true); setError("");
    try {
      const callbackURL = `/auth/complete?returnTo=${encodeURIComponent(settings ? "/settings" : safePortalPath(returnTo))}`;
      const errorCallbackURL = `/auth/google-error?intent=${settings ? "link" : "login"}`;
      const result = settings ? await authClient.linkSocial({ provider: "google", callbackURL, errorCallbackURL }) : await authClient.signIn.social({ provider: "google", callbackURL, errorCallbackURL });
      if (result.error) throw new Error(result.error.message ?? "Google sign-in could not start.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Google sign-in could not start."); flight.current = false; setBusy(false); }
  };
  const disconnect = async () => {
    if (flight.current || !status?.accountId || !status.canDisconnect || status.demo) return;
    flight.current = true; setBusy(true); setError("");
    try {
      const result = await authClient.unlinkAccount({ accountId: status.accountId }); if (result.error) throw new Error(result.error.message ?? "Could not disconnect Google. Sign in again and retry.");
      dialog.current?.close(); await client.invalidateQueries({ queryKey: key });
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not disconnect Google."); void query.refetch(); }
    finally { flight.current = false; setBusy(false); }
  };
  return <div className={settings ? "space-y-3 py-4" : "space-y-3"}>
    {settings && <div><h3 className="text-label-m">Google sign-in</h3><p className="mt-1 text-caption text-tertiary">{!status ? "Loading connection…" : status.demo ? "Demo simulation only. No Google account is linked." : status.connected ? "Connected to this account" : status.configured ? "Not connected. Choose the Google account with your portal email." : "Google sign-in is not configured."}</p></div>}
    {query.isError && <p role="alert" className="text-body-s text-danger-foreground">Could not load Google sign-in. <button type="button" onClick={() => void query.refetch()} className="underline">Try again</button></p>}
    {status?.connected && settings && !status.demo ? <><Button size="sm" variant="secondary" disabled={busy || !status.canDisconnect} onClick={() => { setError(""); dialog.current?.showModal(); }}>Disconnect Google</Button>{!status.canDisconnect && <p className="text-caption text-tertiary">Keep another working sign-in method before disconnecting Google.</p>}</> : <Button variant="secondary" size={settings ? "sm" : "lg"} className={settings ? "" : "w-full"} disabled={!status || busy || (!status.demo && (!status.configured || (!settings && status.authenticated)))} onClick={() => void start()}>{busy ? "Redirecting…" : status?.demo ? settings ? "Simulate Google connection" : "Simulate Google sign-in" : settings ? "Connect Google" : "Continue with Google"}</Button>}
    {!settings && status && !status.demo && !status.configured && <p className="text-caption text-tertiary">Google sign-in is not configured. Use your email and password.</p>}
    {!settings && status?.authenticated && !status.demo && <p className="text-caption text-tertiary">Continue your active session above or sign out before choosing another account.</p>}
    {simulation && <p role="status" className="rounded-control bg-brand-subtle p-3 text-body-s text-brand-foreground">Simulation only: no OAuth request was sent and your Google connection has not changed.{!settings && " Use the prefilled Log in form to explore the demo."}</p>}
    {error && <p role="alert" className="text-body-s text-danger-foreground">{error}</p>}
    <dialog ref={dialog} aria-labelledby="disconnect-google-title" onCancel={(event) => { if (busy) event.preventDefault(); }} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md space-y-4 rounded-card border border-line bg-surface p-6 text-foreground shadow-dialog backdrop:bg-inverse/40"><h2 id="disconnect-google-title" className="text-heading-2">Disconnect Google?</h2><p className="text-secondary">You will keep password sign-in. This disconnects Google from this portal; it does not delete your Google account.</p>{error && <p role="alert" className="text-danger-foreground">{error}</p>}<div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Cancel</Button><Button disabled={busy} onClick={() => void disconnect()}>{busy ? "Disconnecting…" : "Disconnect"}</Button></div></dialog>
  </div>;
};
export { GoogleControl };
