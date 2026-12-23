import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const widths = [96, 256, 384, 640, 960, 1280, 1920];
const roots = ["library-images", "thumbnails", "brands"];
const out = "public/image-variants";
const manifest = {};
let originalBytes = 0, representativeBytes = 0, generated = 0;
await fs.mkdir(out, { recursive: true });
for (const root of roots) {
  let entries;
  try { entries = await fs.readdir(path.join("public", root), { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") continue; throw error; }
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(jpe?g|png|webp|avif)$/i.test(entry.name)) continue;
    const inputPath = path.join("public", root, entry.name);
    const original = await fs.readFile(inputPath);
    const meta = await sharp(original, { limitInputPixels: 40_000_000 }).metadata();
    if (!meta.width || !meta.height || (meta.pages ?? 1) > 1) continue;
    // 작은 로고·아이콘은 원본을 유지합니다.
    if (original.length < 16 * 1024 && Math.max(meta.width, meta.height) <= 384) continue;
    const hash = createHash("sha256").update("v1").update(original).digest("hex").slice(0, 24);
    const source = "/" + root + "/" + entry.name;
    const mapped = {};
    originalBytes += original.length;
    for (const width of widths) {
      const result = await sharp(original, { limitInputPixels: 40_000_000 }).rotate()
        .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 }).toBuffer();
      const shouldResize = Math.max(meta.width, meta.height) > width;
      if (!shouldResize && result.length >= original.length) {
        mapped[width] = source;
      } else {
        const name = hash + "-" + width + ".webp";
        await fs.writeFile(path.join(out, name), result);
        mapped[width] = "/image-variants/" + name;
        generated++;
      }
      if (width === 960) representativeBytes += mapped[width] === source ? original.length : result.length;
    }
    manifest[source] = mapped;
  }
}
await fs.writeFile("src/data/imageVariants.json", JSON.stringify(manifest, null, 2) + "\n");
console.log("자체 이미지 사본 생성: " + JSON.stringify({
  sources: Object.keys(manifest).length, generated, originalBytes, representativeBytes,
  savedPercent: originalBytes ? Math.round((1 - representativeBytes / originalBytes) * 100) : 0,
}));
