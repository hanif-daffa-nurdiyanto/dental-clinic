import "server-only";
import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { assetKeys, manifestSchema, demoAssetSchema, type DemoAsset } from "../contracts";
const fallbackAsset = (key: typeof assetKeys[number]): DemoAsset => ({ src: `/demo-assets/${key}.svg`, fallback: `/demo-assets/${key}.svg`, source: "local", photographer: null, photoUrl: null, photographerUrl: null });
const readDemoAssets = async () => {
  const assets = Object.fromEntries(assetKeys.map((key) => [key, fallbackAsset(key)])) as Record<typeof assetKeys[number], DemoAsset>;
  try {
    const manifest = manifestSchema.parse(JSON.parse(await readFile(resolve("public/demo-assets/manifest.json"), "utf8")));
    for (const key of assetKeys) { const entry = manifest.assets[key]; try { await access(resolve(`public${entry.src}`)); assets[key] = demoAssetSchema.parse(entry); } catch { /* Use the bundled local illustration. */ } }
  } catch { /* The optional asset seed is not required at runtime. */ }
  return assets;
};
export { readDemoAssets };
