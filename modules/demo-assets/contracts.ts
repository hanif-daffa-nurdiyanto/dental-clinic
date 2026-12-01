import { z } from "zod";
const pexelsUrl = z.string().url().refine((value) => new URL(value).protocol === "https:" && ["www.pexels.com", "pexels.com"].includes(new URL(value).hostname));
const demoAssetSchema = z.object({ src: z.string().regex(/^\/demo-assets\/[a-z0-9/-]+\.(webp|svg)$/), fallback: z.string().regex(/^\/demo-assets\/[a-z-]+\.svg$/), source: z.enum(["pexels", "local"]), photographer: z.string().max(200).nullable(), photoUrl: pexelsUrl.nullable(), photographerUrl: pexelsUrl.nullable() });
const assetKeys = ["maria-santos", "paolo-lim", "clinic"] as const;
const manifestSchema = z.object({ version: z.literal(1), assets: z.record(z.enum(assetKeys), demoAssetSchema.extend({ sha256: z.string().regex(/^[0-9a-f]{64}$/), query: z.string(), checkedAt: z.string().datetime(), retryAfter: z.string().datetime().nullable() })) });
type DemoAsset = z.infer<typeof demoAssetSchema>;
export { demoAssetSchema, manifestSchema, assetKeys };
export type { DemoAsset };
