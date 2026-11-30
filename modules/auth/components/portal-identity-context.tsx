"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Me } from "../schemas/me-schema";

const PortalIdentityContext = createContext<Me | null>(null);
const usePortalIdentity = () => useContext(PortalIdentityContext);
const PortalIdentityProvider = ({ identity, children }: { identity: Me | null; children: ReactNode }) => <PortalIdentityContext value={identity}>{children}</PortalIdentityContext>;

export { PortalIdentityContext, usePortalIdentity, PortalIdentityProvider };
