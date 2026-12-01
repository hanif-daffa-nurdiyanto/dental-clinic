import "server-only";
import sharp from "sharp";
const syntheticFileSource = "synthetic-demo-file:v1";
const isSyntheticExample = (row: { source: string; isSynthetic: boolean; storageKey: string | null; mimeType: string }) => row.source === syntheticFileSource && row.isSynthetic && row.storageKey === null && row.mimeType === "image/png";
const renderSyntheticFile = () => sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700"><rect width="1000" height="700" fill="#f3f7f5"/><rect x="35" y="35" width="930" height="630" rx="24" fill="white" stroke="#103e3b" stroke-width="3"/><g font-family="sans-serif" text-anchor="middle" fill="#103e3b"><text x="500" y="180" font-size="46" font-weight="bold">SYNTHETIC DEMO FILE</text><text x="500" y="260" font-size="28">Download / layout example only</text><text x="500" y="360" font-size="30" font-weight="bold">NOT A PATIENT IMAGE</text><text x="500" y="425" font-size="27">Not an X-ray, clinical evidence or prescription</text><text x="500" y="565" font-size="24">No real medical information is represented.</text></g></svg>')).png().toBuffer();
export { syntheticFileSource, isSyntheticExample, renderSyntheticFile };
