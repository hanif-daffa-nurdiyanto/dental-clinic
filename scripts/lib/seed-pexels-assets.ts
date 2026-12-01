import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { assetKeys, manifestSchema } from "../../modules/demo-assets/contracts";

const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const queries = { "maria-santos": "female dentist portrait", "paolo-lim": "male dentist portrait", clinic: "dental clinic interior" };
const photoSchema = z.object({ id: z.number().int().positive(), url: z.string().url(), photographer: z.string().max(200), photographer_url: z.string().url(), src: z.object({ medium: z.string().url(), large: z.string().url() }) });
const safeUrl = (value: string, hosts: string[]) => { const url = new URL(value); if (url.protocol !== "https:" || !hosts.includes(url.hostname) || url.username || url.password || url.port) throw new Error("Untrusted image source"); return url; };
const boundedRead = async (response: Response, limit: number) => {
  if (!response.ok || Number(response.headers.get("content-length")) > limit || !response.body) throw new Error("Asset response unavailable");
  const chunks: Uint8Array[] = []; let size = 0; const reader = response.body.getReader();
  try { while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > limit) throw new Error("Asset too large"); chunks.push(value); } } finally { await reader.cancel().catch(() => undefined); }
  return Buffer.concat(chunks);
};
// Injectable transport/root supports offline checks without consuming API quota.
const seedPexelsAssets = async ({ apiKey, offline = false, refresh = false, transport = fetch, root = process.cwd() }: { apiKey?: string; offline?: boolean; refresh?: boolean; transport?: typeof fetch; root?: string }) => {
  const directory = resolve(root, "public/demo-assets"); const state = resolve(root, ".data/pexels"); await mkdir(state, { recursive: true });
  const lock = resolve(state, "seed.lock"); await mkdir(lock).catch(() => { throw new Error("Asset seeder already running; inspect the lock before retrying."); });
  let searches = 0; let downloads = 0; let reused = 0;
  try {
    const manifestPath = resolve(directory, "manifest.json"); const manifest = manifestSchema.parse(JSON.parse(await readFile(manifestPath, "utf8")));
    for (const key of assetKeys) {
      const entry = manifest.assets[key]; let intact = false;
      try { intact = hash(await readFile(resolve(root, `public${entry.src}`))) === entry.sha256; } catch { /* Missing assets use fallback or cache repair. */ }
      if (intact && entry.source === "pexels" && !refresh) { reused++; continue; }
      if (intact && entry.source === "local" && entry.retryAfter && new Date(entry.retryAfter) > new Date() && !refresh) { reused++; continue; }
      if (offline || !apiKey) {
        if (intact) { reused++; continue; }
        const fallback = await readFile(resolve(root, `public${entry.fallback}`)); manifest.assets[key] = { ...entry, src: entry.fallback, sha256: hash(fallback), source: "local", photographer: null, photoUrl: null, photographerUrl: null }; continue;
      }
      try {
        const cache = resolve(state, `${key}.json`); let photo: z.infer<typeof photoSchema> | undefined;
        if (!refresh) try { photo = photoSchema.parse(JSON.parse(await readFile(cache, "utf8"))); } catch { /* One bounded search for this slot. */ }
        if (!photo) {
          const url = new URL("https://api.pexels.com/v1/search"); url.search = new URLSearchParams({ query: queries[key], per_page: "1", page: "1" }).toString(); searches++;
          const response = await transport(url, { headers: { Authorization: apiKey }, redirect: "error", signal: AbortSignal.timeout(10_000) });
          const result = JSON.parse((await boundedRead(response, 128 * 1024)).toString()); photo = photoSchema.parse(result.photos?.[0]);
          safeUrl(photo.url, ["www.pexels.com", "pexels.com"]); safeUrl(photo.photographer_url, ["www.pexels.com", "pexels.com"]); safeUrl(photo.src.large, ["images.pexels.com"]);
          await writeFile(cache, JSON.stringify(photo), { mode: 0o600 });
        }
        safeUrl(photo.url, ["www.pexels.com", "pexels.com"]); safeUrl(photo.photographer_url, ["www.pexels.com", "pexels.com"]);
        const url = safeUrl(key === "clinic" ? photo.src.large : photo.src.medium, ["images.pexels.com"]); downloads++;
        const response = await transport(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
        if (!response.headers.get("content-type")?.startsWith("image/")) throw new Error("Invalid image type");
        const source = await boundedRead(response, 8 * 1024 * 1024);
        const bytes = await sharp(source, { limitInputPixels: 16_000_000, animated: false }).rotate().resize(key === "clinic" ? 960 : 320, key === "clinic" ? 600 : 320, { fit: "cover" }).webp({ quality: 80 }).toBuffer();
        const sha256 = hash(bytes); const src = `/demo-assets/pexels/${photo.id}-${sha256.slice(0, 20)}.webp`; await mkdir(resolve(directory, "pexels"), { recursive: true }); await writeFile(resolve(root, `public${src}`), bytes);
        manifest.assets[key] = { ...entry, src, source: "pexels", sha256, photographer: photo.photographer, photoUrl: photo.url, photographerUrl: photo.photographer_url, query: queries[key], checkedAt: new Date().toISOString(), retryAfter: null };
      } catch {
        // Preserve an intact downloaded asset during provider failure; otherwise use local art.
        if (intact && entry.source === "pexels") { reused++; continue; }
        const fallback = await readFile(resolve(root, `public${entry.fallback}`));
        manifest.assets[key] = { ...entry, src: entry.fallback, sha256: hash(fallback), source: "local", photographer: null, photoUrl: null, photographerUrl: null, query: queries[key], checkedAt: new Date().toISOString(), retryAfter: new Date(Date.now() + 86_400_000).toISOString() };
      }
    }
    manifestSchema.parse(manifest); await writeFile(`${manifestPath}.tmp`, `${JSON.stringify(manifest, null, 2)}\n`); await rename(`${manifestPath}.tmp`, manifestPath);
    return { searches, downloads, reused, pexels: assetKeys.filter((key) => manifest.assets[key].source === "pexels").length };
  } finally { await rm(lock, { recursive: true, force: true }); }
};
export { seedPexelsAssets };
