import Image from "next/image";

const avatarSizes = { sm: "size-7 text-label-s", md: "size-10 text-label-m", lg: "size-14 text-[18px] leading-[26px] font-medium" } as const;

const Avatar = ({ initials = "AR", size = "md", src }: { src?: string; initials?: string; size?: keyof typeof avatarSizes }) => (
  <span className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-muted text-brand-foreground ${avatarSizes[size]}`}>
    {src ? <Image src={src} width={56} height={56} alt="Profile photo" unoptimized className="size-full object-cover" /> : initials}
  </span>
);

export { Avatar };
