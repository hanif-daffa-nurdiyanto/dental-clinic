import Link from "next/link";
import { LogoutButton } from "./logout-button";

const AccessUnavailableScreen = () => (
  <main className="m-auto w-full max-w-lg space-y-5 p-6"><h1 className="text-heading-1">Portal access unavailable</h1><p className="text-secondary">Your account, clinic, or demo workspace is unavailable. Log out to try another account, or contact the clinic for help.</p><LogoutButton className="rounded-control bg-brand px-4 py-3 text-on-brand">Log out</LogoutButton><p><Link href="/login" className="text-brand-foreground hover:underline">Back to login</Link></p></main>
);

export { AccessUnavailableScreen };
