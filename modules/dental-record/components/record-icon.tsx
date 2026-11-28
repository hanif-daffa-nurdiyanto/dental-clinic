import Image from "next/image";

const iconSizes = { print: 18, download: 18, "download-dark": 18, tip: 16, chevron: 16 } as const;
const RecordIcon = ({ name }: { name: keyof typeof iconSizes }) => (
  <Image src={`/dental-record/${name}.svg`} width={iconSizes[name]} height={iconSizes[name]} alt="" aria-hidden="true" className="shrink-0" />
);

export { RecordIcon };
