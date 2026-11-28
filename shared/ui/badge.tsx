import Image from "next/image";
import type { ComponentProps } from "react";

const badgeTones = ["neutral", "brand", "success", "warning", "danger", "info"] as const;

type BadgeProps = ComponentProps<"span"> & {
  tone?: (typeof badgeTones)[number];
};

const Badge = ({ tone = "neutral", className = "", children, ...props }: BadgeProps) => (
  <span {...props} className={`inline-flex h-6 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-pill border border-line bg-surface pr-2.5 pl-2 text-label-s text-foreground ${className}`}>
    <Image src={`/design-system/badge-${tone}.svg`} width={6} height={6} alt="" aria-hidden="true" />
    {children}
  </span>
);

export { Badge, badgeTones };
export type { BadgeProps };
