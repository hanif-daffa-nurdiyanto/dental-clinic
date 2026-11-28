"use client";

import { useId, type ComponentProps } from "react";

type TextareaProps = ComponentProps<"textarea"> & { label: string };

const Textarea = ({ label, id, className = "", ...props }: TextareaProps) => {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={fieldId} className="text-label-m">{label}</label>
      <textarea {...props} id={fieldId} className={`min-h-24 w-full resize-y rounded-control border border-line bg-surface px-3.5 py-3 text-body-m outline-none placeholder:text-tertiary focus:border-line-brand focus:shadow-focus ${className}`} />
    </div>
  );
};

export { Textarea };
export type { TextareaProps };
