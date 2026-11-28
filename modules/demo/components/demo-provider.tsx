"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

const DemoContext = createContext({ enabled: false, revision: 0, refreshWorkspace: () => {} });
const DemoProvider = ({ enabled, children }: { enabled: boolean; children: ReactNode }) => {
  const [revision, setRevision] = useState(0);
  const refreshWorkspace = useCallback(() => setRevision((current) => current + 1), []);
  return <DemoContext value={{ enabled, revision, refreshWorkspace }}>{children}</DemoContext>;
};
const useDemoEnabled = () => useContext(DemoContext).enabled;
const useDemoSession = () => useContext(DemoContext);

export { DemoProvider, useDemoEnabled, useDemoSession };
