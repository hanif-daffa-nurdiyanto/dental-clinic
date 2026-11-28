import Image from "next/image";

type SettingsIconName = "personal" | "reminders" | "security" | "privacy" | "email" | "phone" | "address" | "chevron" | "lock-brand" | "shield-brand" | "user-brand" | "agreement" | "download" | "logout";

const SettingsIcon = ({ name, active = false }: { name: SettingsIconName; active?: boolean }) => (
  <Image src={`/settings/${name}${active ? "-active" : ""}.svg`} width={18} height={18} alt="" aria-hidden="true" className="shrink-0" />
);

export { SettingsIcon };
