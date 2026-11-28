"use client";

import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { Button, type ButtonProps } from "@/shared/ui";
import { useRouter } from "next/navigation";

type PortalActionName = "booking" | "appointment" | "reschedule" | "record" | "profile" | "appointments";
const ActionContext = createContext<(action: PortalActionName) => void>(() => {});

const actionRoutes: Record<PortalActionName, string> = {
  booking: "/book-appointment",
  appointments: "/my-appointments",
  appointment: "/my-appointments/cleaning-oct-2026",
  reschedule: "/my-appointments/cleaning-oct-2026/reschedule",
  record: "/dental-record",
  profile: "/health-profile",
};

const PortalAction = ({ action, ...props }: ComponentProps<"button"> & { action: PortalActionName }) => {
  const open = useContext(ActionContext);
  return <button {...props} type="button" onClick={() => open(action)} />;
};

const PortalButton = ({ action, onClick, ...props }: ButtonProps & { action: PortalActionName }) => {
  const open = useContext(ActionContext);
  return <Button {...props} onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) open(action); }} />;
};

const PortalActionsProvider = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  return <ActionContext value={(action) => router.push(actionRoutes[action])}>{children}</ActionContext>;
};

export { PortalAction, PortalButton, PortalActionsProvider };
export type { PortalActionName };
