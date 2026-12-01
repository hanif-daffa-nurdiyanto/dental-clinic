"use client";

import { useState } from "react";
import { PortalShell } from "@/modules/portal";
import { PortalContentSkeleton } from "@/modules/portal/components/portal-content-skeleton";
import { useAccountSettings } from "../hooks/use-account-settings";
import { PersonalDetailsForm } from "./personal-details-form";
import { SettingsNavigation } from "./settings-navigation";
import { SettingsReminders } from "./settings-reminders";
import { SettingsAccountSections } from "./settings-account-sections";
import { useSettingsNavigation } from "../hooks/use-settings-navigation";

const SettingsScreen = () => {
  const { active, navigation, onNavigate } = useSettingsNavigation();
  const { query, key } = useAccountSettings();
  const [revision, setRevision] = useState(0);
  const reload = async () => { const result = await query.refetch(); if (result.data) setRevision((value) => value + 1); };
  if (!query.data) return <PortalShell active="settings" title="Settings" subtitle="Your details, reminders and security.">{query.isError ? <p role="alert" className="p-6">Could not load settings. Refresh to try again.</p> : <PortalContentSkeleton variant="profile" />}</PortalShell>;

  return (
    <PortalShell active="settings" title="Settings" subtitle="Your details, reminders and security.">
      <main id="main-content" className="mx-auto grid max-w-[1600px] items-start gap-6 px-4 pt-7 pb-12 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:px-10">
        <div ref={navigation} className="sticky top-18 z-10 min-w-0 lg:top-25"><SettingsNavigation active={active} onNavigate={onNavigate} /></div>
        <div className="min-w-0 space-y-5">
          <PersonalDetailsForm key={`personal-details-${revision}`} data={query.data} queryKey={key} onReload={reload} />
          <SettingsReminders key={`reminders-${revision}`} data={query.data} queryKey={key} onReload={reload} />
          <SettingsAccountSections />
          <p className="text-caption text-tertiary">Personal details, photos and reminder preferences are saved to your account. Security controls follow their availability below.</p>
        </div>
      </main>
    </PortalShell>
  );
};

export { SettingsScreen };
