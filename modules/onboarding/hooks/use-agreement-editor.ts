"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { agreementDataSchema, agreementResultSchema, type AgreementForm } from "../agreement-contracts";

type AgreementData = z.infer<typeof agreementDataSchema>;
const useAgreementEditor = (initial: AgreementData, queryKey: QueryKey) => {
  const client = useQueryClient();
  const [form, setForm] = useState(initial.form);
  const [acceptance, setAcceptance] = useState(initial.acceptance);
  const [savedSnapshot, setSavedSnapshot] = useState(JSON.stringify(initial.form));
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const version = useRef(initial.draftVersion);
  const snapshot = useRef(JSON.stringify(initial.form));
  const accepted = useRef(initial.acceptance);
  const blocked = useRef(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const key = useRef(queryKey);
  const documentId = initial.document.id;
  const persist = useCallback((value: AgreementForm, action: "draft" | "accept" = "draft") => {
    setPending((count) => count + 1);
    const task = queue.current.then(async () => {
      if (blocked.current) throw new Error("Reload the agreement before saving again.");
      if (accepted.current) return;
      const serialized = JSON.stringify(value);
      if (action === "draft" && serialized === snapshot.current) return;
      try {
        const result = await fetchApi("/api/onboarding/agreement", { method: "POST", body: { ...value, agreementVersionId: documentId, expectedVersion: version.current, action }, schema: agreementResultSchema });
        version.current = result.version;
        snapshot.current = serialized;
        setSavedSnapshot(serialized);
        const record = result.acceptedAt ? { acceptedAt: result.acceptedAt, signedName: value.signature.trim() } : null;
        accepted.current = record; setAcceptance(record);
        client.setQueryData<AgreementData>(key.current, (current) => current && ({ ...current, form: value, draftVersion: result.version, acceptance: record }));
      } catch (failure) {
        blocked.current = true;
        setError(failure instanceof Error ? `${failure.message} Reload this page before saving again.` : "Could not save. Reload this page before saving again.");
        throw failure;
      }
    });
    queue.current = task.catch(() => undefined);
    return task.finally(() => setPending((count) => count - 1));
  }, [client, documentId]);
  const dirty = JSON.stringify(form) !== savedSnapshot;
  useEffect(() => {
    if (!dirty || acceptance || error) return;
    const timer = window.setTimeout(() => { void persist(form).catch(() => undefined); }, 450);
    return () => window.clearTimeout(timer);
  }, [form, dirty, acceptance, error, persist]);
  useEffect(() => {
    if (!dirty && pending === 0) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);
  return { form, setForm, persist, acceptance, error, busy: pending > 0, dirty };
};

export { useAgreementEditor };
