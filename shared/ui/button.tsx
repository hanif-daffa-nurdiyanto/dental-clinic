import type { ComponentProps } from "react";

const buttonVariants = {
  primary: "bg-brand text-on-brand hover:enabled:opacity-90",
  secondary: "border border-line-strong bg-surface text-foreground hover:enabled:bg-subtle",
  soft: "bg-brand-subtle text-brand-foreground hover:enabled:bg-brand-muted",
  ghost: "text-brand-foreground hover:enabled:bg-brand-subtle",
  danger: "border border-line-danger bg-surface text-danger-foreground hover:enabled:bg-subtle",
} as const;

const buttonSizes = {
  sm: "h-8 rounded-control-sm px-3 text-button-s",
  md: "h-10 rounded-control px-4 text-button-m",
  lg: "h-12 rounded-control px-5 text-button-m",
} as const;

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof buttonVariants;
  size?: keyof typeof buttonSizes;
};

const Button = ({ variant = "primary", size = "md", type = "button", disabled = false, className = "", ...props }: ButtonProps) => (
  <button
    {...props}
    type={type}
    disabled={disabled}
    className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap transition-colors focus-visible:shadow-focus focus-visible:outline-2 focus-visible:outline-line-brand disabled:cursor-not-allowed motion-reduce:transition-none ${buttonSizes[size]} ${disabled ? "border-transparent bg-muted text-disabled" : buttonVariants[variant]} ${className}`}
  />
);

export { Button };
export type { ButtonProps };
