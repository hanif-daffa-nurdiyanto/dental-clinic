"use client";

import { useEffect, useRef, useState } from "react";
import { fetchApi } from "@/shared/api/fetch-api";
import { demoEntrySchema, type DemoEntry, type DemoKind } from "../contracts";
import { useDemoEnabled } from "../components/demo-provider";

// Credentials live only in this form's memory, never in QueryClient/storage/URLs.
const useDemoEntry = (kind: DemoKind) => {
  const enabled = useDemoEnabled();
  const pending = useRef<Promise<DemoEntry> | null>(null);
  const [entry, setEntry] = useState<DemoEntry | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    pending.current ??= fetchApi("/api/demo/entry", { method: "POST", body: { kind }, schema: demoEntrySchema });
    void pending.current.then((data) => { if (mounted) setEntry(data); }).catch(() => { if (mounted) setError("Demo could not be prepared. Refresh to try again, or use your own account."); });
    return () => { mounted = false; };
  }, [enabled, kind]);
  return { enabled, entry, error, loading: enabled && !entry && !error };
};

export { useDemoEntry };
