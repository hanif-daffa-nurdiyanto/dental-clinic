"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/shared/ui";
import { useQueryScope } from "@/shared/query/query-provider";
import { queryKeys } from "@/shared/query/query-keys";
import { fetchApi } from "@/shared/api/fetch-api";
import { apiErrorSchema } from "@/shared/api/contracts";
import { usePortalIdentity } from "@/modules/auth/components/portal-session-provider";

const avatarSchema = z.object({ url: z.string().nullable(), version: z.string().uuid().nullable() });
const ProfilePhoto = () => {
  const scope = useQueryScope(); const identity = usePortalIdentity(); const client = useQueryClient();
  const key = scope ? queryKeys.resource(scope, identity?.patient?.id ?? "self", "avatar") : ["anonymous", "avatar"];
  const photo = useQuery({ queryKey: key, queryFn: ({ signal }) => fetchApi("/api/account/avatar/metadata", { schema: avatarSchema, signal }), enabled: Boolean(scope), staleTime: 60_000 });
  const input = useRef<HTMLInputElement>(null); const busy = useRef(false); const [validation, setValidation] = useState("");
  const mutation = useMutation({ mutationFn: async (file: File) => {
    const body = new FormData(); body.set("file", file);
    let response: Response;
    try { response = await fetch("/api/account/avatar", { method: "POST", credentials: "same-origin", body }); }
    catch { throw new Error("The upload result is not confirmed. Reload the saved photo before trying again."); }
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) { const error = apiErrorSchema.safeParse(payload); throw new Error(error.success ? error.data.error.message : "Could not save the photo. Reload before trying again."); }
    return avatarSchema.parse((payload as { data: unknown }).data);
  }, retry: false, onSuccess: (saved) => { client.setQueryData(key, saved); void client.invalidateQueries(); } });
  const choose = async (file: File | undefined) => {
    if (!file || busy.current || !scope || photo.isPending) return;
    mutation.reset(); setValidation("");
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setValidation("Choose a JPG, PNG or WebP image up to 5 MB."); return; }
    busy.current = true; try { await mutation.mutateAsync(file); } catch { /* Preserve the last confirmed photo. */ } finally { busy.current = false; }
  };
  const reload = async () => { const result = await photo.refetch(); if (result.isSuccess) { mutation.reset(); void client.invalidateQueries(); } };
  const name = identity?.patient ? `${identity.patient.firstName} ${identity.patient.lastName}` : identity?.user.name ?? "Patient";
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
  return <section aria-label="Profile photo" className="mt-5 space-y-3"><div className="flex flex-wrap items-center gap-4"><span className="flex size-22 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-subtle text-heading-3 text-brand-foreground">{photo.data?.url ? <Image src={photo.data.url} width={88} height={88} alt="Saved profile photo" unoptimized className="size-full object-cover" /> : initials}</span><div className="min-w-0 flex-1"><h2 className="wrap-break-word text-heading-3">{name}</h2><p className="mt-1 text-body-s text-secondary">Patient {identity?.patient?.patientNumber}</p><p className="mt-1 text-caption text-tertiary">JPG, PNG or WebP · up to 5 MB</p></div><Button size="sm" variant="secondary" disabled={mutation.isPending || !scope || photo.isPending} onClick={() => input.current?.click()}>{mutation.isPending ? "Uploading…" : "Change photo"}</Button><input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose profile photo" className="hidden" disabled={mutation.isPending || !scope || photo.isPending} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void choose(file); }} /></div>{validation && <p role="alert" className="text-danger-foreground">{validation}</p>}{mutation.isError && <p role="alert" className="text-danger-foreground">{mutation.error.message} <button type="button" onClick={() => void reload()} className="underline">Reload saved photo</button></p>}{mutation.isSuccess && <p role="status" className="text-body-s text-secondary">Photo saved to your account.</p>}{photo.isError && <p role="alert" className="text-body-s text-danger-foreground">Could not load the saved photo.</p>}</section>;
};

export { ProfilePhoto };
