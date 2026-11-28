import Image from "next/image";

const iconSizes = { back: 16, calendar: 18, reschedule: 18, location: 20, duration: 20, cost: 20, reference: 20, check: 12, directions: 18, message: 18, cancel: 18 } as const;
type VisitIconName = keyof typeof iconSizes;

const VisitIcon = ({ name }: { name: VisitIconName }) => (
  <Image src={`/appointment-detail/${name}.svg`} width={iconSizes[name]} height={iconSizes[name]} alt="" aria-hidden="true" className="shrink-0" />
);

export { VisitIcon };
export type { VisitIconName };
