"use client";

import { useId, type ComponentProps } from "react";

type InputProps = ComponentProps<"input"> & {
  label: string;
  helperText?: string;
  error?: string;
};

const Input = ({ label, helperText, error, id, className = "", "aria-describedby": describedBy, ...props }: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const message = error || helperText;
  const messageId = `${inputId}-message`;

  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={inputId} className="text-label-m text-foreground">{label}</label>
      <input
        {...props}
        id={inputId}
        aria-invalid={Boolean(error) || props["aria-invalid"]}
        aria-describedby={[describedBy, message && messageId].filter(Boolean).join(" ") || undefined}
        className={`h-field w-full min-w-0 rounded-control border bg-surface px-3.5 text-body-m text-foreground outline-none placeholder:text-tertiary focus:border-[1.5px] focus:border-line-brand focus:shadow-focus disabled:cursor-not-allowed disabled:border-line-subtle disabled:bg-muted disabled:text-disabled disabled:placeholder:text-disabled ${error ? "border-line-danger border-[1.5px] focus:border-line-danger" : "border-line"} ${className}`}
      />
      {message && <p id={messageId} className={`text-caption ${error ? "text-danger-foreground" : "text-tertiary"}`}>{message}</p>}
    </div>
  );
};

export { Input };
export type { InputProps };
