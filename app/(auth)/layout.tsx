import type { ReactNode } from "react";
import { AuthPreviewProvider, RegistrationProvider } from "@/modules/auth";

const AuthLayout = ({ children }: { children: ReactNode }) => <AuthPreviewProvider><RegistrationProvider>{children}</RegistrationProvider></AuthPreviewProvider>;

export default AuthLayout;
