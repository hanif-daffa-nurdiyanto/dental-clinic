import Image from "next/image";

const iconSizes = {
  "day-open": 5, "day-selected": 5, "legend-open": 6,
  "service-checkup": 20, "service-cleaning": 20, "service-filling": 20,
  "service-whitening": 20, "service-braces": 20, "service-pain": 20,
  "dentist-select": 18, "select-chevron": 18,
  "month-previous": 16, "month-next": 16, waitlist: 16,
  "summary-service": 20, "summary-date": 20, "summary-dentist": 20,
  "review-arrow": 18, back: 16, "review-service": 20, "review-date": 20,
  "review-dentist": 20, "review-location": 20, "confirm-check": 18,
  "policy-info": 18, "success-check": 34, "fact-dentist": 14,
  "fact-location": 14, "fact-reference": 14, "add-calendar": 20,
} as const;

type BookingIconName = keyof typeof iconSizes;
const BookingIcon = ({ name }: { name: BookingIconName }) => (
  <Image src={`/booking/${name}.svg`} width={iconSizes[name]} height={iconSizes[name]} alt="" aria-hidden="true" className="shrink-0" />
);

export { BookingIcon };
export type { BookingIconName };
