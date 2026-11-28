import Image from "next/image";

const iconSizes = {
  "logo-mark": 32,
  "hero-status": 8,
  "book-appointment": 22,
  "dental-record": 22,
  "health-profile": 22,
  "arrow-right": 18,
  "chevron-brand": 16,
  check: 16,
  "check-small": 14,
  "map-marker": 18,
  "map-pin": 16,
  clock: 16,
  directions: 18,
  "chevron-right": 16,
  "nav-home": 20,
  "nav-book": 20,
  "nav-book-active": 20,
  "nav-appointments": 20,
  "nav-appointments-active": 20,
  "nav-record": 20,
  "nav-record-active": 20,
  "nav-health": 20,
  "nav-health-active": 20,
  phone: 16,
  settings: 20,
  logout: 20,
  plus: 18,
  bell: 20,
  "chevron-down": 16,
} as const;

type PortalIconName = keyof typeof iconSizes;

const PortalIcon = ({ name }: { name: PortalIconName }) => (
  <Image src={`/portal/${name}.svg`} alt="" aria-hidden="true" width={iconSizes[name]} height={iconSizes[name]} className="shrink-0" />
);

export { PortalIcon };
export type { PortalIconName };
