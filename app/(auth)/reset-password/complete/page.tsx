import Link from "next/link";
import { AuthShell } from "@/modules/auth/components/auth-shell";
const ResetCompletePage = () => <AuthShell><h1 className="text-heading-1">Password updated</h1><p className="mt-4 text-secondary">Your password was updated and previous sessions were revoked. Log in with your new password. Demo visitors can start a fresh demo from login.</p><Link href="/login" className="mt-5 inline-block text-brand-foreground underline">Back to login</Link></AuthShell>;
export default ResetCompletePage;
