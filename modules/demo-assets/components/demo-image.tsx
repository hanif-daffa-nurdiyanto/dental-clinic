"use client";
import Image from "next/image";
import { useState } from "react";
import type { DemoAsset } from "../contracts";
const DemoImage = ({ asset, portrait = false, label }: { asset: DemoAsset; portrait?: boolean; label?: string }) => {
  const [failed, setFailed] = useState(false);
  return <figure className={portrait ? "flex min-w-0 items-start gap-3" : "min-w-0 space-y-1.5"}><Image src={failed ? asset.fallback : asset.src} width={portrait ? 80 : 480} height={portrait ? 80 : 300} alt={portrait ? "Illustrative demo clinician image" : "Illustrative demo clinic image"} unoptimized onError={() => setFailed(true)} className={portrait ? "size-14 shrink-0 rounded-full object-cover" : "aspect-8/5 w-full rounded-control object-cover"} /><figcaption className="min-w-0 text-caption text-tertiary">{label && <p className="mb-1 text-body-s text-foreground">{label}</p>}{asset.source === "pexels" && !failed ? <>Illustrative stock photo · <a href={asset.photographerUrl ?? asset.photoUrl!} target="_blank" rel="noreferrer" className="underline">{asset.photographer}</a> on <a href={asset.photoUrl!} target="_blank" rel="noreferrer" className="underline">Pexels</a>. {portrait ? "Not a photo of the named clinician." : "Not the actual clinic."}</> : "Local demo illustration."}</figcaption></figure>;
};
export { DemoImage };
