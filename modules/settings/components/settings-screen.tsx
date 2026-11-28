"use client";

import { useState } from "react";
import { PortalShell } from "@/modules/portal";
import { initialPersonalDetails } from "../data/settings-data";
import { PersonalDetailsForm } from "./personal-details-form";
import { SettingsNavigation } from "./settings-navigation";
import { SettingsReminders } from "./settings-reminders";
import { SettingsAccountSections } from "./settings-account-sections";
import { useSettingsNavigation } from "../hooks/use-settings-navigation";

const SettingsScreen = () => {
  const { active, navigation, onNavigate } = useSettingsNavigation();
  const [details, setDetails] = useState(initialPersonalDetails);

  return (
    <PortalShell active="settings" title="Settings" subtitle="Your details, reminders and security.">
      <main id="main-content" className="mx-auto grid max-w-[1600px] items-start gap-6 px-4 pt-7 pb-12 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:px-10">
        <div ref={navigation} className="sticky top-18 z-10 min-w-0 lg:top-25"><SettingsNavigation active={active} onNavigate={onNavigate} /></div>
        <div className="min-w-0 space-y-5">
          <PersonalDetailsForm onSave={setDetails} />
          <SettingsReminders details={details} />
          <SettingsAccountSections />
          <p className="text-caption text-tertiary">Design preview. Changes and photos stay on this page until you leave or refresh; nothing is uploaded or saved to a clinic account.</p>
        </div>
      </main>
    </PortalShell>
  );
};

export { SettingsScreen };
