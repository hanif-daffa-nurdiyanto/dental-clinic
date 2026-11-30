"use client";

import type { QueryKey } from "@tanstack/react-query";
import { Button, Toggle } from "@/shared/ui";
import type { AccountSettings } from "../contracts";
import { useSaveSettings } from "../hooks/use-account-settings";

const SettingsReminders = ({ data, queryKey, onReload }: { data: AccountSettings; queryKey: QueryKey; onReload: () => Promise<void> }) => {
  const mutation = useSaveSettings(queryKey);
  const reminders = [{ id: "email", label: "Email the day before", description: data.email }, { id: "text", label: "Text message 2 hours before", description: data.personal.mobile ?? "No saved mobile number" }, { id: "record", label: "When my dental record is updated", description: "Email" }, { id: "checkup", label: "Check-up due reminders", description: "Every 6 months" }, { id: "news", label: "Clinic news and offers", description: "Occasional email" }] as const;
  const save = async (reminders: AccountSettings["reminders"]) => { try { await mutation.submit({ kind: "reminders", reminders }, data.reminderVersion); } catch { /* Toggles show confirmed server state only. */ } };
  return <section id="reminders" aria-labelledby="reminders-title" className="scroll-mt-42 rounded-card border border-line bg-surface p-5 sm:p-7 lg:scroll-mt-25"><h2 id="reminders-title" className="font-editorial text-[28px] leading-8.5 tracking-[-0.01em]">Reminders</h2><p className="mt-1 text-secondary">Choose your reminder preferences.</p><div className="mt-3 divide-y divide-line-subtle">{reminders.map((item) => <div key={item.id} className="flex items-center justify-between gap-5 py-3.5"><div className="min-w-0"><h3 className="text-label-m">{item.label}</h3><p className="mt-0.5 wrap-break-word text-caption text-tertiary">{item.description}</p></div><Toggle label={item.label} checked={data.reminders[item.id]} disabled={mutation.pending || mutation.uncertain} onChange={(checked) => void save({ ...data.reminders, [item.id]: checked })} /></div>)}</div>{mutation.saved && <p role="status" className="mt-3 text-body-s text-secondary">Reminder preferences saved.</p>}{mutation.error && <p role="alert" className="mt-3 text-danger-foreground">{mutation.error}</p>}{mutation.uncertain && <Button variant="secondary" disabled={mutation.pending} onClick={() => void save(data.reminders)}>Retry reminder save</Button>}{mutation.error && <Button variant="secondary" disabled={mutation.pending} onClick={() => void onReload()}>Reload saved settings</Button>}<p className="mt-3 text-caption text-tertiary">Delivery follows clinic configuration. Preferences are saved; this action does not send an email or SMS.</p></section>;
};

export { SettingsReminders };
