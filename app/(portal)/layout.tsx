import type { ReactNode } from "react";
import { PortalFrame } from "@/modules/portal/components/portal-frame";

const PortalLayout = ({ children }: { children: ReactNode }) => <PortalFrame>{children}</PortalFrame>;

export default PortalLayout;
