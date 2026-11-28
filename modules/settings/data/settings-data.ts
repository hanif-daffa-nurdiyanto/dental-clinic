type PersonalDetails = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: string;
  email: string;
  mobile: string;
  address: string;
};

const initialPersonalDetails: PersonalDetails = {
  firstName: "Andrea",
  lastName: "Reyes",
  dateOfBirth: "1994-03-14",
  sex: "Female",
  email: "andrea.reyes@gmail.com",
  mobile: "+63 917 555 0142",
  address: "14 Mahogany St, Loyola Heights, Quezon City 1108",
};

const settingsSections = [
  { id: "personal-details", label: "Personal details", icon: "personal" },
  { id: "reminders", label: "Reminders", icon: "reminders" },
  { id: "sign-in-security", label: "Sign-in and security", icon: "security" },
  { id: "privacy-data", label: "Privacy and data", icon: "privacy" },
] as const;

type SettingsSection = (typeof settingsSections)[number]["id"];

export { initialPersonalDetails, settingsSections };
export type { PersonalDetails, SettingsSection };
