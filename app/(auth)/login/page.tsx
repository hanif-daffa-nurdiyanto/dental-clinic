import { LoginScreen } from "@/modules/auth";
import { Suspense } from "react";
import { safePortalPath } from "@/modules/auth/redirects";

type LoginProps = { searchParams: Promise<{ returnTo?: string | string[] }> };
const LoginContent = async ({ searchParams }: LoginProps) => <LoginScreen returnTo={safePortalPath((await searchParams).returnTo)} />;
const LoginPage = (props: LoginProps) => <Suspense fallback={<div role="status" className="p-6 text-secondary">Loading login…</div>}><LoginContent {...props} /></Suspense>;

export default LoginPage;
