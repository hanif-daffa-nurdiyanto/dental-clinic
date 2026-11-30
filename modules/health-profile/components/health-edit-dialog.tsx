"use client";

import { useEffect, useRef, useState } from "react";
import type { QueryKey } from "@tanstack/react-query";
import { Button, Input } from "@/shared/ui";
import { HealthAnswerFields } from "@/modules/onboarding/components/health-answer-fields";
import { toHealthForm, fromHealthForm } from "@/modules/auth/data/health-form";
import type { HealthDraft } from "@/modules/auth/data/registration-data";
import { unansweredQuestions } from "@/modules/onboarding/health-contracts";
import { updateHealthProfileSchema, type HealthProfileData } from "../contracts";
import { useUpdateHealthProfile } from "../hooks/use-update-health-profile";

type HealthEditDialogProps = { kind: "answers" | "contact"; data: HealthProfileData; queryKey: QueryKey; onClose: () => void; onReload: () => Promise<void> };
const HealthEditDialog = ({ kind, data, queryKey, onClose, onReload }: HealthEditDialogProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [initial] = useState(data);
  const [health, setHealth] = useState(() => toHealthForm(initial.answers));
  const [skipped, setSkipped] = useState(initial.answers.skippedQuestions);
  const [contact, setContact] = useState(initial.contact ?? { name: "", relationship: "", phone: "" });
  const [removeContact, setRemoveContact] = useState(false);
  const [reloading, setReloading] = useState(false);
  const mutation = useUpdateHealthProfile(initial.version, queryKey);
  const busy = mutation.pending || reloading;
  const locked = busy || mutation.uncertain;
  const answers = fromHealthForm(health, false);
  const unanswered = unansweredQuestions(answers);
  const changes = kind === "answers" ? { kind, answers: { ...answers, skippedQuestions: skipped.filter((key) => unanswered.includes(key)) } } : { kind, contact: removeContact ? null : contact };
  const valid = updateHealthProfileSchema.safeParse({ ...changes, expectedVersion: initial.version, requestKey: "00000000-0000-4000-8000-000000000000" }).success;
  const update = <K extends keyof HealthDraft>(key: K, value: HealthDraft[K]) => setHealth((current) => ({ ...current, [key]: value }));
  const toggle = (key: "allergies" | "conditions", option: string, exclusive: string) => setHealth((current) => ({ ...current, [key]: current[key].includes(option) ? current[key].filter((value) => value !== option) : option === exclusive ? [option] : [...current[key].filter((value) => value !== exclusive), option] }));
  const save = async () => { try { await mutation.submit(changes); onClose(); } catch { /* Retain inputs until the server confirms or the patient reloads. */ } };
  const reload = async () => { setReloading(true); try { await onReload(); onClose(); } catch { setReloading(false); } };
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} aria-labelledby="health-edit-title" onClose={onClose} onCancel={(event) => { if (locked) event.preventDefault(); }} className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-card border border-line bg-surface p-5 text-foreground shadow-dialog backdrop:bg-inverse/40 sm:p-7"><form className="space-y-5" onSubmit={(event) => { event.preventDefault(); void save(); }}><div><h2 id="health-edit-title" className="text-heading-2">{kind === "answers" ? "Update my answers" : "Edit emergency contact"}</h2><p className="mt-2 text-body-s text-secondary">Changes are saved to your clinic health profile after confirmation.</p></div>
    <fieldset disabled={locked} className="min-w-0 space-y-4">{kind === "answers" ? <><HealthAnswerFields health={health} update={update} toggle={toggle} /><label className="flex items-start gap-3"><input type="checkbox" checked={unanswered.length > 0 && unanswered.every((key) => skipped.includes(key))} disabled={unanswered.length === 0} onChange={(event) => setSkipped(event.target.checked ? unanswered : [])} className="mt-1 size-5 accent-brand" /><span>Skip remaining unanswered questions and discuss them with my dentist.</span></label><p className="text-caption text-secondary">Answer or explicitly skip every question. Add details when surgery or medication is Yes.</p></> : <><label className="flex items-center gap-3"><input type="checkbox" checked={removeContact} onChange={(event) => setRemoveContact(event.target.checked)} className="size-5 accent-brand" />Remove emergency contact</label><fieldset disabled={removeContact} className="space-y-4"><Input label="Contact name" required value={contact.name} maxLength={200} onChange={(event) => setContact((current) => ({ ...current, name: event.target.value }))} /><Input label="Relationship" required value={contact.relationship} maxLength={100} onChange={(event) => setContact((current) => ({ ...current, relationship: event.target.value }))} /><Input label="Phone number" type="tel" required value={contact.phone} maxLength={40} onChange={(event) => setContact((current) => ({ ...current, phone: event.target.value }))} /></fieldset></>}</fieldset>
    {mutation.error && <p role="alert" className="text-danger-foreground">{mutation.error}</p>}{mutation.uncertain && <p role="status" className="text-secondary">The result is not confirmed. Retry sends the same request safely, or reload the saved profile.</p>}
    <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">{mutation.error && <Button variant="secondary" disabled={busy} onClick={() => void reload()}>Reload saved profile</Button>}<Button variant="secondary" disabled={locked} onClick={() => dialog.current?.close()}>Cancel</Button><Button type="submit" disabled={busy || (!valid && !mutation.uncertain)}>{mutation.pending ? "Saving…" : mutation.uncertain ? "Retry save" : "Save changes"}</Button></div>
  </form></dialog>;
};

export { HealthEditDialog };
