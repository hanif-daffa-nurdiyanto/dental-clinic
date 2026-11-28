import { useState } from "react";
import { Toggle } from "@/shared/ui";
import type { PersonalDetails } from "../data/settings-data";

const SettingsReminders = ({ details }: { details: PersonalDetails }) => {
  const [preferences, setPreferences] = useState({ email: true, text: true, record: true, checkup: false, news: false });
  const [changed, setChanged] = useState(false);
  const reminders = [
    { id: "email", label: "Email the day before", description: details.email },
    { id: "text", label: "Text message 2 hours before", description: details.mobile },
    { id: "record", label: "When my dental record is updated", description: "Email" },
    { id: "checkup", label: "Check-up due reminders", description: "Every 6 months" },
    { id: "news", label: "Clinic news and offers", description: "Occasional email" },
  ] as const;

  return (
    <section id="reminders" aria-labelledby="reminders-title" className="scroll-mt-42 rounded-card border border-line bg-surface p-5 sm:p-7 lg:scroll-mt-25"><h2 id="reminders-title" className="font-editorial text-[28px] leading-8.5 tracking-[-0.01em]">Reminders</h2><p className="mt-1 text-secondary">Choose how we remind you about visits.</p><div className="mt-3 divide-y divide-line-subtle">{reminders.map((item) => <div key={item.id} className="flex items-center justify-between gap-5 py-3.5"><div className="min-w-0"><h3 className="text-label-m">{item.label}</h3><p className="mt-0.5 wrap-break-word text-caption text-tertiary">{item.description}</p></div><Toggle label={item.label} checked={preferences[item.id]} onChange={(checked) => { setPreferences((current) => ({ ...current, [item.id]: checked })); setChanged(true); }} /></div>)}</div>{changed && <p role="status" className="mt-2 text-body-s text-secondary">Reminder preferences updated in this preview. No clinic preferences have changed.</p>}</section>
  );
};

export { SettingsReminders };
