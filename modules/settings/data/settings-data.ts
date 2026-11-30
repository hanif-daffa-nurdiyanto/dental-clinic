const settingsSections = [
  { id: "personal-details", label: "Personal details", icon: "personal" },
  { id: "reminders", label: "Reminders", icon: "reminders" },
  { id: "sign-in-security", label: "Sign-in and security", icon: "security" },
  { id: "privacy-data", label: "Privacy and data", icon: "privacy" },
] as const;

type SettingsSection = (typeof settingsSections)[number]["id"];

export { settingsSections };
export type { SettingsSection };
