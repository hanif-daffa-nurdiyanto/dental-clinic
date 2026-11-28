import Image from "next/image";

const iconSizes = { download: 18, clock: 16, dentist: 16, chevron: 18, "month-previous": 18, "month-next": 18, reschedule: 16, cancel: 16, phone: 16 } as const;
type AppointmentIconName = keyof typeof iconSizes;

const AppointmentIcon = ({ name }: { name: AppointmentIconName }) => (
  <Image src={`/appointments/${name}.svg`} width={iconSizes[name]} height={iconSizes[name]} alt="" aria-hidden="true" className="shrink-0" />
);

export { AppointmentIcon };
