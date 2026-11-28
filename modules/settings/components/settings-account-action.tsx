import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/ui";

const actionContent = {
  password: { title: "Change password", description: "Password changes are not connected in this preview. No account password will be changed." },
  google: { title: "Google sign-in", description: "Google sign-in is not connected in this preview. No Google account will be linked." },
  agreement: { title: "Clinic agreement", description: "The design records this agreement as signed on 2 October 2026. The agreement document was not supplied, so its contents are unavailable in this preview." },
  request: { title: "Download my data", description: "This would request a copy of your profile, visits and dental record. No request is sent from this preview." },
  close: { title: "Close my account", description: "Your dental record is kept by the clinic as the law requires. This preview does not close an account or delete any data." },
} as const;
type SettingsAccountAction = keyof typeof actionContent;

const SettingsAccountDialog = ({ action, onClose }: { action: SettingsAccountAction; onClose: () => void }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirmed, setConfirmed] = useState(false);
  const content = actionContent[action];
  const confirmLabel = { request: "Preview request", close: "Preview account closure" } as const;
  const confirmable = action === "request" || action === "close";
  useEffect(() => { dialog.current?.showModal(); }, []);

  return <dialog ref={dialog} onClose={onClose} aria-labelledby="settings-action-title" className="fixed inset-0 m-auto w-[calc(100%_-_2rem)] max-w-md rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40"><div className="space-y-5"><h2 id="settings-action-title" className="text-heading-2">{content.title}</h2><p className="text-secondary">{content.description}</p>{confirmed && <p role="status" className="rounded-control bg-brand-subtle p-3 text-brand-foreground">Preview complete. Your account and clinic data have not changed; no request was sent.</p>}<div className="flex flex-wrap justify-end gap-3"><Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button>{confirmable && !confirmed && <Button variant={action === "close" ? "danger" : "primary"} onClick={() => setConfirmed(true)}>{confirmLabel[action]}</Button>}</div></div></dialog>;
};

export { SettingsAccountDialog };
export type { SettingsAccountAction };
