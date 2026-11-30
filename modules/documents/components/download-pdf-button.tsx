"use client";

import { useRef, useState } from "react";
import { Button, type ButtonProps } from "@/shared/ui";
import { apiErrorSchema } from "@/shared/api/contracts";

type DownloadPdfButtonProps = { href: string; label: string; variant?: ButtonProps["variant"]; className?: string; size?: ButtonProps["size"] };
const DownloadPdfButton = ({ href, label, variant = "secondary", className, size }: DownloadPdfButtonProps) => {
  const flight = useRef(false); const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const download = async () => {
    if (flight.current) return;
    flight.current = true; setPending(true); setError("");
    try {
      if (!href.startsWith("/api/documents/")) throw new Error("Invalid document link.");
      const response = await fetch(href, { credentials: "same-origin", cache: "no-store", redirect: "error" });
      if (!response.ok) { const parsed = apiErrorSchema.safeParse(await response.json().catch(() => null)); throw new Error(parsed.success ? parsed.data.error.message : "Could not download this document."); }
      if (!response.headers.get("content-type")?.startsWith("application/pdf")) throw new Error("The server did not return a PDF.");
      const url = URL.createObjectURL(await response.blob()); const link = document.createElement("a");
      link.href = url; link.download = response.headers.get("content-disposition")?.match(/filename="([A-Za-z0-9_.-]+)"/)?.[1] ?? "document.pdf"; document.body.append(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Could not download this document. Please try again."); }
    finally { flight.current = false; setPending(false); }
  };
  return <span className={`inline-flex flex-col items-start gap-2 ${className ?? ""}`}><Button variant={variant} size={size} disabled={pending} aria-busy={pending} onClick={() => void download()}>{pending ? "Preparing PDF…" : label}</Button>{error && <span role="alert" className="text-body-s text-danger-foreground">{error}</span>}</span>;
};

export { DownloadPdfButton };
