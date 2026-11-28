"use client";

import { useId, useRef } from "react";
import { Button, type ButtonProps } from "@/shared/ui";
import { RecordIcon } from "./record-icon";

type RecordPdfButtonProps = {
  label: string;
  title: string;
  description: string;
  variant?: ButtonProps["variant"];
  className?: string;
  onPrint?: () => void;
};

const RecordPdfButton = ({
  label,
  title,
  description,
  variant,
  className,
  onPrint = () => window.print(),
}: RecordPdfButtonProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <Button
        variant={variant}
        className={className}
        onClick={() => dialog.current?.showModal()}
      >
        <RecordIcon
          name={variant === "secondary" ? "download-dark" : "download"}
        />
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-card border border-line bg-surface p-7 text-foreground shadow-dialog backdrop:bg-inverse/40 print:hidden"
      >
        <div className="space-y-5">
          <h2 id={titleId} className="text-heading-2">
            {title}
          </h2>
          <p className="text-secondary">
            Choose Save as PDF in your browser’s print dialog. {description}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={() => {
                dialog.current?.close();
                onPrint();
              }}
            >
              Continue to print
            </Button>
            <Button variant="secondary" onClick={() => dialog.current?.close()}>
              Close
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
};

export { RecordPdfButton };
