import { Suspense } from "react";
import Link from "next/link";
import { googleErrorMessage } from "@/modules/auth/google/contracts";
const GoogleError = async ({ searchParams }: { searchParams: Promise<{ error?: string; intent?: string }> }) => {
  const params = await searchParams;
  return <main className="mx-auto max-w-lg space-y-5 px-6 py-20"><h1 className="text-heading-1">Google sign-in could not finish</h1><p role="alert" className="text-secondary">{googleErrorMessage(typeof params.error === "string" ? params.error : "")}</p><Link href={params.intent === "link" ? "/settings#sign-in-security" : "/login"} className="text-brand-foreground underline">{params.intent === "link" ? "Back to Settings" : "Back to login"}</Link></main>;
};
const GoogleErrorPage = (props: { searchParams: Promise<{ error?: string; intent?: string }> }) => <Suspense fallback={<p className="p-6">Loading sign-in status…</p>}><GoogleError {...props} /></Suspense>;
export default GoogleErrorPage;
