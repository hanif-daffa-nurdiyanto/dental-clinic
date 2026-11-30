"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Button, Input } from "@/shared/ui";
import { authClient } from "@/modules/auth/auth-client";
import { fetchApi } from "@/shared/api/fetch-api";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import type { AccountSettings } from "../contracts";

const demoMessageSchema = z.object({ stage: z.string(), recipient: z.string(), url: z.string().url() }).nullable();
const EmailChange = ({ data }: { data: AccountSettings }) => {
  const scope = useQueryScope(); const [newEmail, setNewEmail] = useState(""); const [pending, setPending] = useState(false); const [error, setError] = useState(""); const [requested, setRequested] = useState(false);
  const message = useQuery({ queryKey: scope ? queryKeys.resource(scope, "self", "demo-email") : ["anonymous", "demo-email"], queryFn: ({ signal }) => fetchApi("/api/account/demo-email", { schema: demoMessageSchema, signal }), enabled: Boolean(scope && data.demoEmail), staleTime: 0 });
  const submit = async () => {
    if (pending) return; setPending(true); setError("");
    try { const result = await authClient.changeEmail({ newEmail, callbackURL: "/settings" }); if (result.error) throw new Error(result.error.message ?? "Could not request email verification."); setRequested(true); await message.refetch(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not request email verification."); } finally { setPending(false); }
  };
  return <section aria-label="Change account email" className="mt-6 space-y-3 border-t border-line pt-5"><h2 className="text-heading-3">Account email</h2><p className="wrap-break-word text-secondary">{data.email}</p>{data.emailChangeAvailable ? <><p className="text-body-s text-secondary">Your current email stays in use until verification is complete.</p><div className="flex flex-wrap items-end gap-3"><div className="min-w-0 flex-1"><Input label="New email address" type="email" maxLength={254} value={newEmail} disabled={pending} onChange={(event) => setNewEmail(event.target.value)} helperText={data.demoEmail ? "Demo uses synthetic .invalid addresses. No email is sent." : undefined} /></div><Button variant="secondary" disabled={pending || !z.string().email().safeParse(newEmail).success || newEmail === data.email} onClick={() => void submit()}>{pending ? "Requesting…" : "Request email change"}</Button></div></> : <p className="text-body-s text-secondary">Email verification delivery is not configured. Your account email cannot be changed here yet.</p>}{error && <p role="alert" className="text-danger-foreground">{error}</p>}{requested && <p role="status" className="text-body-s text-secondary">Verification requested. Your account email has not changed yet.</p>}{data.demoEmail && message.data && <div className="space-y-2 rounded-control bg-brand-subtle p-4"><p className="text-body-s">Demo verification for {message.data.recipient} · {message.data.stage === "current-email" ? "Approve using current email" : "Confirm new email"}</p><a href={message.data.url} className="inline-block text-brand-foreground underline">Open demo verification</a></div>}</section>;
};

export { EmailChange };
