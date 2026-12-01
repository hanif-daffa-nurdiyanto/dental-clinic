import { Suspense } from "react";
import { ResetPasswordScreen } from "@/modules/auth/password-reset/reset-password-screen";
const metadata = { referrer: "no-referrer" as const, robots: { index: false, follow: false } };
const ResetContent = async ({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) => { const params = await searchParams; return <ResetPasswordScreen token={typeof params.token === "string" ? params.token : undefined} invalid={Boolean(params.error)} />; };
const ResetPage = (props: { searchParams: Promise<{ token?: string; error?: string }> }) => <Suspense fallback={<p className="p-6">Loading reset form…</p>}><ResetContent {...props} /></Suspense>;
export { metadata };
export default ResetPage;
