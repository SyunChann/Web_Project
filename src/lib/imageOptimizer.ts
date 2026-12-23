import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
import { imageVariantVersion, imageWidths, publicImageSource } from "@/lib/imageSource";

export const imageCacheBucket = "image-variants";
const maxInputBytes = 10 * 1024 * 1024;
const maxOutputBytes = 5 * 1024 * 1024;
const pending = new Map<string, Promise<Response>>();
const week = 7 * 24 * 60 * 60;
const cacheHeaders = { "Cache-Control": "public, max-age=86400, s-maxage=" + week, "X-Content-Type-Options": "nosniff" };

function original(source: string) {
  return new Response(null, { status: 307, headers: { Location: source, "Cache-Control": "public, max-age=60, s-maxage=300", "X-Content-Type-Options": "nosniff" } });
}
function cached(url: string) {
  return new Response(null, { status: 307, headers: { ...cacheHeaders, Location: url } });
}
function storage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000), cache: "no-store" }) },
  }) : null;
}
async function boundedImage(response: Response) {
  if (!response.ok || !/^image\/(?:jpeg|png|webp|avif|gif)(?:;|$)/i.test(response.headers.get("content-type") ?? "")) throw Error("image unavailable");
  const declared = Number(response.headers.get("content-length"));
  if (declared > maxInputBytes) { await response.body?.cancel(); throw Error("image too large"); }
  const reader = response.body?.getReader();
  if (!reader) throw Error("image body missing");
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > maxInputBytes) throw Error("image too large");
      chunks.push(part.value);
    }
  } catch (error) { await reader.cancel().catch(() => {}); throw error; }
  finally { reader.releaseLock(); }
  return Buffer.concat(chunks, total);
}
async function sourceImage(source: string) {
  let url = source;
  for (let redirects = 0; redirects < 3; redirects++) {
    const response = await fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { Accept: "image/webp,image/avif,image/*", "User-Agent": "SyunArchiveImages/1.0" } });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      const next = location && publicImageSource(new URL(location, url).href, process.env.NEXT_PUBLIC_SUPABASE_URL);
      if (!next) throw Error("image redirect not allowed");
      url = next;
      continue;
    }
    return boundedImage(response);
  }
  throw Error("image redirect limit");
}
async function makeVariant(source: string, width: number, key: string): Promise<Response> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const cacheUrl = base ? base + "/storage/v1/object/public/" + imageCacheBucket + "/" + key : null;
  if (cacheUrl) {
    try {
      const hit = await fetch(cacheUrl, { method: "HEAD", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(3000) });
      if (hit.ok && hit.headers.get("content-type")?.startsWith("image/webp")) return cached(cacheUrl);
    } catch { /* 사본 저장소 장애가 원본 표시를 막지 않습니다. */ }
  }
  const bytes = await sourceImage(source);
  const meta = await sharp(bytes, { limitInputPixels: 40_000_000 }).metadata();
  if (!meta.width || !meta.height || !["jpeg", "png", "webp", "avif", "gif"].includes(meta.format ?? "")) throw Error("unsupported image");
  if ((meta.pages ?? 1) > 1) return original(source);
  const result = await sharp(bytes, { limitInputPixels: 40_000_000 }).rotate()
    .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 }).toBuffer();
  if (result.length > maxOutputBytes) return original(source);
  if (Math.max(meta.width, meta.height) <= width && result.length >= bytes.length) return original(source);
  const client = storage();
  if (client && cacheUrl) {
    try {
      const { error } = await client.storage.from(imageCacheBucket).upload(key, result, { contentType: "image/webp", cacheControl: String(week), upsert: false });
      if (!error || ("statusCode" in error && String(error.statusCode) === "409")) return cached(cacheUrl);
    } catch { /* 저장 실패 시에도 이미 만든 WebP를 제공합니다. */ }
  }
  return new Response(new Uint8Array(result), { headers: { ...cacheHeaders, "Content-Type": "image/webp", "Content-Length": String(result.length) } });
}
export async function optimizedImageResponse(raw: string, width: number): Promise<Response> {
  const source = publicImageSource(raw, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!source || !imageWidths.some(value => value === width)) return new Response(null, { status: 400, headers: { "Cache-Control": "no-store" } });
  const key = imageVariantVersion + "/" + createHash("sha256").update(source).digest("hex") + "-" + width + ".webp";
  let work = pending.get(key);
  if (!work) {
    if (pending.size >= 4) return original(source);
    work = makeVariant(source, width, key).catch(() => original(source));
    pending.set(key, work);
    void work.finally(() => pending.delete(key));
  }
  // Response 본문을 요청 간에 공유하거나 한 요청에서 소비하지 않습니다.
  return (await work).clone();
}
