import assert from "node:assert/strict";
import { mkdtemp, mkdir, copyFile, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { seedPexelsAssets } from "./lib/seed-pexels-assets";
import { assetKeys } from "../modules/demo-assets/contracts";
const check = async () => {
  const root = await mkdtemp(join(tmpdir(), "dental-assets-"));
  try {
    const directory = join(root, "public/demo-assets"); await mkdir(directory, { recursive: true });
    const manifest = JSON.parse(await readFile("public/demo-assets/manifest.json", "utf8"));
    for (const key of assetKeys) { await copyFile(`public/demo-assets/${key}.svg`, join(directory, `${key}.svg`)); const bytes = await readFile(join(directory, `${key}.svg`)); manifest.assets[key] = { ...manifest.assets[key], src: `/demo-assets/${key}.svg`, source: "local", sha256: createHash("sha256").update(bytes).digest("hex"), retryAfter: null, photographer: null, photoUrl: null, photographerUrl: null }; }
    const reset = () => writeFile(join(directory, "manifest.json"), JSON.stringify(manifest)); await reset();
    const noNetwork: typeof fetch = async () => { throw new Error("Unexpected network request"); };
    assert.equal((await seedPexelsAssets({ root, offline: true, transport: noNetwork })).searches, 0);
    let failures = 0; const failed: typeof fetch = async () => { failures++; return new Response("unavailable", { status: 503 }); };
    assert.equal((await seedPexelsAssets({ root, apiKey: "synthetic-test-key", transport: failed })).pexels, 0); assert.equal(failures, 3);
    await seedPexelsAssets({ root, apiKey: "synthetic-test-key", transport: noNetwork });
    await reset(); const bytes = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#103e3b" } }).png().toBuffer();
    const successful: typeof fetch = async (input, options) => {
      const url = new URL(String(input));
      if (url.hostname === "api.pexels.com") { assert.equal((options?.headers as Record<string, string>).Authorization, "synthetic-test-key"); return Response.json({ photos: [{ id: 1, url: "https://www.pexels.com/photo/example-1/", photographer: "Synthetic tester", photographer_url: "https://www.pexels.com/@synthetic/", src: { medium: "https://images.pexels.com/photos/1/example.png", large: "https://images.pexels.com/photos/1/example.png" } }] }); }
      assert.equal(options?.headers, undefined); return new Response(bytes, { headers: { "Content-Type": "image/png" } });
    };
    const first = await seedPexelsAssets({ root, apiKey: "synthetic-test-key", transport: successful }); assert.equal(first.searches, 3); assert.equal(first.downloads, 3);
    const repeated = await seedPexelsAssets({ root, apiKey: "synthetic-test-key", transport: noNetwork }); assert.equal(repeated.searches, 0); assert.equal(repeated.downloads, 0);
    const current = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8")); await rm(join(root, `public${current.assets.clinic.src}`));
    // Shared mock IDs may share an output file; all repairs still reuse the cached photo metadata.
    const repaired = await seedPexelsAssets({ root, apiKey: "synthetic-test-key", transport: successful }); assert.equal(repaired.searches, 0); assert.ok(repaired.downloads > 0);
    console.info("Passed: offline fallback, provider-failure cooldown, bounded downloads, attribution, secret header separation, cached rerun and repair without new search.");
  } finally { await rm(root, { recursive: true, force: true }); }
};
void check().catch(() => { console.error("Asset checks failed; credentials hidden."); process.exitCode = 1; });
