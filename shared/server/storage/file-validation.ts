import "server-only";
import sharp from "sharp";
import { StorageError } from "./private-storage";

const sniffType = (bytes: Uint8Array) => {
  const b = Buffer.from(bytes);
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  return null;
};
const prepareAvatar = async (file: File) => {
  const fail = () => new StorageError(422, "INVALID_PHOTO", "Choose a valid, non-animated JPG, PNG or WebP image up to 5 MB and 16 megapixels.");
  if (file.size === 0 || file.size > 5 * 1024 * 1024) throw fail();
  const bytes = Buffer.from(await file.arrayBuffer()); const type = sniffType(bytes);
  if (!type || !["image/jpeg", "image/png", "image/webp"].includes(type) || file.type !== type) throw fail();
  try {
    const image = sharp(bytes, { limitInputPixels: 16_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if ((metadata.pages ?? 1) !== 1 || !metadata.width || !metadata.height) throw fail();
    return await image.rotate().resize(512, 512, { fit: "cover", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
  } catch { throw fail(); }
};
const readUpload = async (request: Request) => {
  const limit = 5 * 1024 * 1024 + 64 * 1024;
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;") || Number(request.headers.get("content-length") ?? 0) > limit) throw new StorageError(422, "INVALID_PHOTO", "Choose one image up to 5 MB.");
  const reader = request.body?.getReader(); if (!reader) throw new StorageError(422, "INVALID_PHOTO", "Choose one image.");
  const chunks: Uint8Array[] = []; let size = 0;
  while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > limit) { await reader.cancel(); throw new StorageError(422, "INVALID_PHOTO", "Choose one image up to 5 MB."); } chunks.push(value); }
  let form: FormData;
  try { form = await new Response(Buffer.concat(chunks), { headers: { "content-type": request.headers.get("content-type")! } }).formData(); }
  catch { throw new StorageError(422, "INVALID_PHOTO", "Choose one valid image."); }
  const file = form.get("file");
  if (!(file instanceof File) || [...form.keys()].length !== 1) throw new StorageError(422, "INVALID_PHOTO", "Choose one image.");
  return file;
};

export { sniffType, prepareAvatar, readUpload };
