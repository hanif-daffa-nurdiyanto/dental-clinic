import { useEffect, useRef } from "react";
import { Button } from "@/shared/ui";
const actionContent = {
  password: { title: "Change password", description: "Password changes are not connected in this preview. No account password will be changed." },
  google: { title: "Google sign-in", description: "Google sign-in is not connected in this preview. No Google account will be linked." },
} as const;
type SettingsAccountAction = keyof typeof actionContent;
const SettingsAccountDialog = ({ action, onClose }: { action: SettingsAccountAction; onClose: () => void }) => {
  const dialog = useRef<HTMLDialogElement>(null); const content = actionContent[action];
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} onClose={onClose} aria-labelledby="settings-action-title" className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40"><div className="space-y-5"><h2 id="settings-action-title" className="text-heading-2">{content.title}</h2><p className="text-secondary">{content.description}</p><div className="flex justify-end"><Button variant="secondary" onClick={() => dialog.current?.close()}>Close</Button></div></div></dialog>;
};
export { SettingsAccountDialog };
export type { SettingsAccountAction };
