"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import type { z } from "zod";
import { fetchApi } from "@/shared/api/fetch-api";
import { healthDataSchema } from "../health-contracts";
import type { HealthAnswers } from "../contracts";

type HealthData = z.infer<typeof healthDataSchema>;
const useHealthEditor = (initial: HealthData, key: QueryKey) => {
  const client = useQueryClient();
  const [saved, setSaved] = useState(JSON.stringify(initial.answers));
  const [pending, setPending] = useState(0);
  const [error, setError] = useState("");
  const version = useRef(initial.version);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const snapshot = useRef(JSON.stringify(initial.answers));
  const blocked = useRef(false);
  const finished = useRef(false);
  const cacheKey = useRef(key);
  const persist = useCallback((answers: HealthAnswers, action: "draft" | "finish" = "draft") => {
    setPending((count) => count + 1);
    const task = queue.current.then(async () => {
      if (blocked.current) throw new Error("Reload before saving again.");
      if (finished.current || (action === "draft" && JSON.stringify(answers) === snapshot.current)) return;
      try {
        const result = await fetchApi("/api/onboarding/health", { method: "POST", body: { answers, expectedVersion: version.current, action }, schema: healthDataSchema });
        version.current = result.version; snapshot.current = JSON.stringify(result.answers); setSaved(snapshot.current);
        finished.current = result.submittedAt !== null;
        client.setQueryData(cacheKey.current, result);
      } catch (failure) { blocked.current = true; setError(`${failure instanceof Error ? failure.message : "Could not save."} Reload before saving again.`); throw failure; }
    });
    queue.current = task.catch(() => undefined);
    return task.finally(() => setPending((count) => count - 1));
  }, [client]);
  return { persist, saved, pending, error };
};
const useHealthAutosave = (answers: HealthAnswers, editor: ReturnType<typeof useHealthEditor>) => {
  const serialized = JSON.stringify(answers);
  const dirty = serialized !== editor.saved;
  const { persist, error, pending } = editor;
  useEffect(() => {
    if (!dirty || error) return;
    const timer = window.setTimeout(() => { void persist(JSON.parse(serialized)).catch(() => undefined); }, 450);
    return () => window.clearTimeout(timer);
  }, [serialized, dirty, error, persist]);
  useEffect(() => {
    if (!dirty && pending === 0) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, pending]);
  return dirty;
};

export { useHealthEditor, useHealthAutosave };
