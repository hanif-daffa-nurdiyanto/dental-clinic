import Image from "next/image";

const AuthIcon = ({ name }: { name: "email" | "lock" | "eye" | "mail" }) => (
  <Image src={`/auth/${name}.svg`} width={name === "mail" ? 32 : 18} height={name === "mail" ? 32 : 18} alt="" aria-hidden="true" className="shrink-0" />
);

export { AuthIcon };
