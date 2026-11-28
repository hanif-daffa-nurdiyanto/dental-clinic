import Image from "next/image";

const HealthIcon = ({ name }: { name: "edit" | "shield" | "arrow" | "lock" }) => (
  <Image src={`/health-profile/${name}.svg`} width={name === "lock" ? 16 : 18} height={name === "lock" ? 16 : 18} alt="" aria-hidden="true" className="shrink-0" />
);

export { HealthIcon };
