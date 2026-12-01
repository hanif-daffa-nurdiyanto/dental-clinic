import Link from "next/link";
const AccountClosedPage = () => <main className="mx-auto max-w-lg space-y-5 px-6 py-20"><h1 className="text-heading-1">Demo account closed</h1><p className="text-secondary">Portal access is closed and all sessions have been revoked. Synthetic clinical records remain until normal demo cleanup. You can start a new demo from the login page.</p><Link href="/login" className="text-brand-foreground underline">Back to login</Link></main>;
export default AccountClosedPage;
