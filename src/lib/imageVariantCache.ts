import "server-only";
import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { imageVariantVersion, imageWidths, publicImageSource } from "@/lib/imageSource";

export const imageCacheBucket = "image-variants";
export function imageCacheKey(source: string, width: number) {
  return imageVariantVersion + "/" + createHash("sha256").update(source).digest("hex") + "-" + width + ".webp";
}
export function imageCacheClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: AbortSignal.timeout(5000), cache: "no-store" }) },
  }) : null;
}
// 원본 술 사진을 지울 때 파생 사본도 함께 지웁니다. 글 저장 결과는 정리 장애에 영향받지 않습니다.
export async function removeDrinkImageVariants(paths: string[]) {
  if (!paths.length) return;
  try {
    const client = imageCacheClient(), base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
    if (!client || !base) return;
    const keys = paths.flatMap(path => {
      const raw = base + "/storage/v1/object/public/drink-photos/" + path.split("/").map(encodeURIComponent).join("/");
      const source = publicImageSource(raw, base);
      return source ? imageWidths.map(width => imageCacheKey(source, width)) : [];
    });
    if (keys.length) await client.storage.from(imageCacheBucket).remove(keys);
  } catch { /* 원본 변경은 이미 저장되었습니다. */ }
}
